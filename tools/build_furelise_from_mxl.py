#!/usr/bin/env python3
"""Generate web/data/furelise-levels.json directly from Lionel's MusicXML score.

Every partial across Levels 1-10 is extracted strictly inside a single rest-free
run of Staff 1 (RH) or Staff 2 (LH) aligned cleanly to MusicXML <beam> boundaries.
Every phrase carries its exact MusicXML <beam> tag groups so notation.js preserves
Beethoven's beaming and standalone flagged notes verbatim.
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


def parse_mxl_structured(mxl_path: Path) -> dict:
    """Parse Staff 1 (RH) and Staff 2 (LH) timeline, rest-free runs, and measure events."""
    with zipfile.ZipFile(mxl_path) as z:
        container = ET.fromstring(z.read("META-INF/container.xml"))
        rootfile = container.find(".//{*}rootfile").attrib["full-path"]
        root = ET.fromstring(z.read(rootfile))

    divs = 1
    timeline: dict[int, list[dict]] = {1: [], 2: []}
    for meas in root.findall(".//part/measure"):
        m_num = int(meas.attrib["number"])
        attr = meas.find("attributes")
        if attr is not None and attr.find("divisions") is not None:
            divs = int(attr.findtext("divisions"))
        t = 0
        last_t = 0
        evs: dict[int, dict[int, list[tuple[int, str, float, list[str]]]]] = {1: {}, 2: {}}
        rest_onsets: dict[int, dict[int, float]] = {1: {}, 2: {}}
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
                st = int(ch.findtext("staff") or 1)
                if ch.find("rest") is not None:
                    if onset not in rest_onsets[st]:
                        rest_onsets[st][onset] = dur / divs
                    continue
                if ch.find("grace") is not None:
                    continue
                ties = [el.attrib.get("type") for el in ch.findall("tie")]
                if "stop" in ties and "start" not in ties:
                    continue
                step = ch.findtext("pitch/step")
                alt = int(ch.findtext("pitch/alter") or 0)
                octv = int(ch.findtext("pitch/octave"))
                acc = {0: "", 1: "#", -1: "b"}.get(alt)
                if acc is None:
                    raise ValueError(f"Unsupported alter={alt} in m.{m_num}")
                midi = (octv + 1) * 12 + SEMI[step] + alt
                beams = [
                    b.text
                    for b in sorted(ch.findall("beam"), key=lambda el: int(el.attrib.get("number", 1)))
                ]
                evs[st].setdefault(onset, []).append(
                    (midi, f"{step}{acc}{octv}", dur / divs, beams)
                )
        for st in (1, 2):
            all_onsets = sorted(set(evs[st].keys()) | set(rest_onsets[st].keys()))
            for onset in all_onsets:
                if onset in rest_onsets[st] and onset not in evs[st]:
                    b = round(rest_onsets[st][onset], 6)
                    dur_tok = DUR_MAP.get(b)
                    timeline[st].append(
                        {
                            "rest": True,
                            "m": m_num,
                            "beats": b,
                            "tok": f"r{dur_tok}" if dur_tok else None,
                            "midis": [],
                            "beams": [],
                        }
                    )
                else:
                    notes = sorted(evs[st][onset], key=lambda item: item[0])
                    b = round(notes[0][2], 6)
                    dur_tok = DUR_MAP.get(b)
                    beams = next((n[3] for n in notes if n[3]), [])
                    tok = "+".join(n[1] for n in notes) + dur_tok if dur_tok else None
                    timeline[st].append(
                        {
                            "rest": False,
                            "m": m_num,
                            "beats": b,
                            "tok": tok,
                            "midis": [n[0] for n in notes],
                            "beams": beams,
                        }
                    )

    runs: dict[int, list[list[dict]]] = {1: [[]], 2: [[]]}
    for st in (1, 2):
        for item in timeline[st]:
            if item["rest"]:
                if runs[st][-1]:
                    runs[st].append([])
            else:
                runs[st][-1].append(item)
        runs[st] = [r for r in runs[st] if r]
    return {"timeline": timeline, "runs": runs}


def beams_self_contained(chunk: list[dict]) -> bool:
    """Return True iff every beam level inside chunk begins and closes cleanly."""
    pitched = [ev for ev in chunk if not ev["rest"]]
    max_lvl = max((len(ev["beams"]) for ev in pitched), default=0)
    for lvl in range(max_lvl):
        open_beam = False
        for ev in pitched:
            tag = ev["beams"][lvl] if lvl < len(ev["beams"]) else None
            if tag is None:
                if open_beam:
                    return False
            elif tag == "begin":
                if open_beam:
                    return False
                open_beam = True
            elif tag == "continue":
                if not open_beam:
                    return False
            elif tag == "end":
                if not open_beam:
                    return False
                open_beam = False
            elif tag == "backward hook":
                if not open_beam and lvl == 0:
                    return False
            elif tag == "forward hook":
                pass
            else:
                return False
        if open_beam:
            return False
    return True


def slice_rest_free_run(
    runs: dict[int, list[list[dict]]],
    hand: str,
    run_idx: int,
    start: int,
    count: int,
    name: str,
) -> dict:
    """Slice a rest-free, beam-boundary-aligned partial from runs[staff][run_idx]."""
    staff = 1 if hand == "r" else 2
    run = runs[staff][run_idx]
    chunk = run[start : start + count]
    if len(chunk) != count or count <= 0:
        raise ValueError(f"{name}: slice staff={staff} run={run_idx}[{start}:{start+count}] out of bounds")
    if any(ev["tok"] is None for ev in chunk):
        raise ValueError(f"{name}: unsupported tuplet duration in slice")
    if not beams_self_contained(chunk):
        raise ValueError(
            f"{name}: slice crosses a MusicXML beam group boundary: {[ev['beams'] for ev in chunk]}"
        )
    total_beats = round(sum(ev["beats"] for ev in chunk), 6)
    if abs(total_beats * 8 - round(total_beats * 8)) > 1e-6:
        raise ValueError(f"{name}: total beats {total_beats} cannot be expressed in 4/8/16/32 meter")
    lo, hi = HAND_RANGE[hand]
    all_midis = [m for ev in chunk for m in ev["midis"]]
    if min(all_midis) < lo or max(all_midis) > hi:
        raise ValueError(f"{name}: pitch range {min(all_midis)}..{max(all_midis)} outside {hand} range")

    return {
        "hand": hand,
        "name": name,
        "key": 0,
        "text": " ".join(ev["tok"] for ev in chunk),
        "beams": [ev["beams"] for ev in chunk],
        "mxlSource": {
            "staff": staff,
            "startMeasure": chunk[0]["m"],
            "endMeasure": chunk[-1]["m"],
        },
        "_first": tuple(chunk[0]["midis"]),
        "_midis": tuple(all_midis),
    }


def slice_boss_measures(
    timeline: dict[int, list[dict]], hand: str, m_start: int, m_end: int, name: str
) -> dict:
    """Slice a full 4-measure block from timeline[staff], preserving exact rests & beams."""
    staff = 1 if hand == "r" else 2
    chunk = [ev for ev in timeline[staff] if m_start <= ev["m"] <= m_end]
    # Trim leading/trailing rests at excerpt edges, preserving all internal rests faithfully
    while chunk and chunk[0]["rest"]:
        chunk.pop(0)
    while chunk and chunk[-1]["rest"]:
        chunk.pop()
    if not chunk:
        raise ValueError(f"{name}: empty measure range m.{m_start}-{m_end}")
    if any(ev["tok"] is None for ev in chunk):
        raise ValueError(f"{name}: unsupported duration in m.{m_start}-{m_end}")
    if not beams_self_contained(chunk):
        raise ValueError(f"{name}: beam boundary open in m.{m_start}-{m_end}")
    total_beats = round(sum(ev["beats"] for ev in chunk), 6)
    if abs(total_beats * 8 - round(total_beats * 8)) > 1e-6:
        raise ValueError(f"{name}: total beats {total_beats} cannot be expressed in 4/8/16/32 meter")
    lo, hi = HAND_RANGE[hand]
    pitched = [ev for ev in chunk if not ev["rest"]]
    all_midis = [m for ev in pitched for m in ev["midis"]]
    if min(all_midis) < lo or max(all_midis) > hi:
        raise ValueError(f"{name}: pitch range {min(all_midis)}..{max(all_midis)} outside {hand} range")
    if len(all_midis) < 10:
        raise ValueError(f"{name}: boss excerpt has only {len(all_midis)} notes (<10)")

    return {
        "hand": hand,
        "name": name,
        "key": 0,
        "text": " ".join(ev["tok"] for ev in chunk),
        "beams": [ev["beams"] for ev in pitched],
        "mxlSource": {
            "staff": staff,
            "startMeasure": m_start,
            "endMeasure": m_end,
        },
        "_midis": tuple(all_midis),
    }


SPAWN_OFFSETS = {
    1: [620],
    2: [580, 880],
    3: [580, 820, 1020],
}
FIRST_CHECKPOINT_AT = 1120
CHECKPOINT_STEP = 740


def _split_chunk_sizes(n: int, prefer_two_first: bool = False) -> list[int]:
    if n <= 3:
        return [n]
    if n == 4:
        return [2, 2]
    if n == 5:
        return [2, 3] if prefer_two_first else [3, 2]
    if n == 6:
        return [2, 2, 2] if prefer_two_first else [3, 3]
    out: list[int] = []
    rem = n
    while rem > 4:
        out.append(3)
        rem -= 3
    if rem == 4:
        out.extend([2, 2])
    elif rem > 0:
        out.append(rem)
    return out


def make_waves(
    wave_defs: list[tuple[str, str, list[tuple[str, int, int | None, str]]]],
    *,
    prefer_two_wave0: bool = False,
) -> list[dict]:
    if not wave_defs:
        return []
    first_hand = wave_defs[0][1]
    grouped = [w for w in wave_defs if w[1] == first_hand] + [w for w in wave_defs if w[1] != first_hand]
    waves = []
    part_numerals = ["I", "II", "III", "IV"]
    for g_idx, (w_name, hand, entries) in enumerate(grouped):
        sizes = _split_chunk_sizes(len(entries), prefer_two_first=(prefer_two_wave0 and g_idx == 0))
        pos = 0
        for s_idx, sz in enumerate(sizes):
            slice_entries = entries[pos : pos + sz]
            pos += sz
            offsets = SPAWN_OFFSETS[len(slice_entries)]
            foes = []
            for k, (kind, _at, up, pid) in enumerate(slice_entries):
                foe: dict = {"kind": kind, "at": offsets[k], "notes": [pid]}
                if up is not None:
                    foe["up"] = up
                foes.append(foe)
            label = w_name if len(sizes) == 1 else f"{w_name} ({part_numerals[s_idx]})"
            waves.append({"name": label, "hand": hand, "foes": foes})
    for idx, w in enumerate(waves):
        w["at"] = 0 if idx == 0 else FIRST_CHECKPOINT_AT + (idx - 1) * CHECKPOINT_STEP
    return waves


def build_campaign(parsed: dict) -> dict:
    runs = parsed["runs"]
    timeline = parsed["timeline"]

    # Map rest-free runs by (staff, startMeasure, len) verification
    specs = [
        # Level 1: Main Theme RH (m.0-11), 0 rests crossed, exact MusicXML beams, 6 phrases x 3 = 18 foes
        {
            "n": 1,
            "name": "Emerald Meadow",
            "setting": "meadow",
            "hand": "r",
            "idea": "Fur Elise Main Theme, right hand only (m.0-11, rest-free phrases)",
            "letters": True,
            "pace": 0.9,
            "phrases": {
                "a-open": ("r", 0, 0, 9, "Motif I (m.0-2)"),
                "a-am":   ("r", 1, 0, 4, "Am Climb (m.2-3)"),
                "a-e7":   ("r", 2, 0, 4, "E7 Climb (m.3-4)"),
                "a-cad":  ("r", 5, 0, 4, "Cadence Home (m.7-8)"),
                "a-turn": ("r", 6, 0, 4, "C Climb (m.9-10)"),
                "a-desc": ("r", 6, 4, 4, "F-E Descent (m.10-11)"),
            },
            "waves": [
                ("The First Notes", "r", [
                    ("mouse", 460, None, "a-open"),
                    ("mouse", 690, None, "a-am"),
                    ("hedgehog", 910, None, "a-e7"),
                    ("mouse", 1120, None, "a-cad"),
                    ("mouse", 1320, None, "a-turn"),
                    ("hedgehog", 1510, None, "a-desc"),
                ]),
                ("Echoes in the Grass", "r", [
                    ("mouse", 440, None, "a-open"),
                    ("hedgehog", 680, None, "a-am"),
                    ("mouse", 900, None, "a-e7"),
                    ("hedgehog", 1110, None, "a-cad"),
                    ("mouse", 1310, 1, "a-turn"),
                    ("mouse", 1500, None, "a-desc"),
                ]),
                ("Sunlight Clearing", "r", [
                    ("hedgehog", 450, None, "a-open"),
                    ("mouse", 680, None, "a-am"),
                    ("hedgehog", 910, None, "a-e7"),
                    ("mouse", 1120, None, "a-cad"),
                    ("hedgehog", 1320, None, "a-turn"),
                    ("mouse", 1520, 1, "a-desc"),
                ]),
            ],
        },
        # Level 2: Main Theme LH (m.2-13), clean 3-note arpeggio partials, 0 rests crossed, 5 phrases (2-3x) = 13 foes
        {
            "n": 2,
            "name": "Whispering Birch Grove",
            "setting": "birchgrove",
            "hand": "l",
            "idea": "Fur Elise Main Theme, left hand broken-chord arpeggios (m.2-13, rest-free)",
            "letters": True,
            "pace": 0.92,
            "phrases": {
                "lh-am": ("l", 0, 0, 3, "Am Bass (m.2)"),
                "lh-e7": ("l", 1, 0, 3, "E7 Bass (m.3)"),
                "lh-c":  ("l", 7, 0, 3, "C Bass (m.10)"),
                "lh-g":  ("l", 8, 0, 3, "G Bass (m.11)"),
                "lh-e4": ("l", 10, 0, 3, "Octave E Bass (m.13)"),
            },
            "waves": [
                ("Birch Shadows", "l", [
                    ("mouse", 580, None, "lh-am"),
                    ("hedgehog", 820, None, "lh-e7"),
                    ("mouse", 1020, None, "lh-c"),
                ]),
                ("Bark & Branch", "l", [
                    ("hedgehog", 580, None, "lh-g"),
                    ("hedgehog", 880, None, "lh-e4"),
                ]),
                ("Waltz of Roots", "l", [
                    ("hedgehog", 580, None, "lh-am"),
                    ("cabbage", 820, None, "lh-e7"),
                    ("bat", 1020, None, "lh-c"),
                ]),
                ("Midnight Canopy", "l", [
                    ("hedgehog", 580, None, "lh-am"),
                    ("bat", 880, None, "lh-g"),
                ]),
                ("Root Cadence", "l", [
                    ("cabbage", 580, None, "lh-e4"),
                    ("frog", 820, None, "lh-c"),
                    ("hedgehog", 1020, 1, "lh-g"),
                ]),
            ],
        },
        # Level 3: Main Theme Both Hands alternating r->l->r->l, 9 rest-free phrases x 2 = 18 foes
        {
            "n": 3,
            "name": "The Mossy Bridge",
            "setting": "mossbridge",
            "hand": "r",
            "idea": "Fur Elise Main Theme, alternating right hand and left hand waves (m.0-12, rest-free)",
            "letters": False,
            "pace": 0.96,
            "phrases": {
                "r-open": ("r", 0, 0, 9, "Motif I (m.0-2)"),
                "r-am":   ("r", 1, 0, 4, "Am Climb (m.2-3)"),
                "r-e7":   ("r", 2, 0, 4, "E7 Climb (m.3-4)"),
                "r-turn": ("r", 6, 0, 4, "C Climb (m.9-10)"),
                "r-cad":  ("r", 6, 8, 4, "E Descent (m.11-12)"),
                "l-am":   ("l", 0, 0, 3, "Am Bass (m.2)"),
                "l-e":    ("l", 1, 0, 3, "E7 Bass (m.3)"),
                "l-c":    ("l", 7, 0, 3, "C Bass (m.10)"),
                "l-g":    ("l", 8, 0, 3, "G Bass (m.11)"),
            },
            "waves": [
                ("Right Hand Across the Brook", "r", [
                    ("mouse", 450, None, "r-open"),
                    ("frog", 690, None, "r-am"),
                    ("bat", 920, None, "r-e7"),
                    ("hedgehog", 1150, None, "r-turn"),
                    ("crow", 1370, None, "r-cad"),
                ]),
                ("Left Hand Under the Arch", "l", [
                    ("frog", 460, None, "l-am"),
                    ("cabbage", 700, None, "l-e"),
                    ("bat", 940, None, "l-c"),
                    ("scarecrow", 1170, None, "l-g"),
                ]),
                ("Right Hand Returns", "r", [
                    ("frog", 460, None, "r-open"),
                    ("crow", 700, None, "r-am"),
                    ("soldier", 940, None, "r-e7"),
                    ("scarecrow", 1170, None, "r-turn"),
                    ("hedgehog", 1390, 1, "r-cad"),
                ]),
                ("Left Hand Cadence", "l", [
                    ("cabbage", 460, None, "l-am"),
                    ("scarecrow", 700, None, "l-e"),
                    ("soldier", 940, None, "l-c"),
                    ("crow", 1170, None, "l-g"),
                ]),
            ],
        },
        # Level 4: F Major B-Section RH + 4/8-note fast-run chunks (m.25-34), 6 phrases x 3 = 18 foes
        {
            "n": 4,
            "name": "Wildflower Glade",
            "setting": "wildflower",
            "hand": "r",
            "idea": "F Major B-section right hand melody + 4-note and 8-note C-major run chunks (m.25-34)",
            "letters": False,
            "pace": 1.0,
            "phrases": {
                "b-song": ("r", 17, 3, 3, "F Song (m.25)"),
                "b-leap": ("r", 17, 6, 4, "Bb Leap (m.26)"),
                "b-fall": ("r", 17, 10, 6, "Scale Fall (m.27)"),
                "b-turn": ("r", 17, 16, 6, "Turnback (m.28)"),
                "b-run4": ("r", 17, 36, 4, "4-Note Run (m.32)"),
                "b-run8": ("r", 17, 52, 8, "8-Note Cascade (m.33-34)"),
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
        # Level 5: F Major B-Section LH Alberti + chords (m.24-36), 6 phrases x 3 = 18 foes
        {
            "n": 5,
            "name": "The Hollow Oak",
            "setting": "hollowoak",
            "hand": "l",
            "idea": "F Major B-section left hand Alberti patterns & cadence chords (m.24-36)",
            "letters": False,
            "pace": 1.02,
            "phrases": {
                "blh-a":  ("l", 20, 0, 6, "B-Section Pickup (m.24)"),
                "blh-f":  ("l", 20, 6, 6, "F Alberti (m.25)"),
                "blh-e":  ("l", 20, 36, 6, "Am Pivot (m.30)"),
                "blh-g":  ("l", 20, 42, 6, "C7 Bounce (m.31)"),
                "blh-c":  ("l", 22, 3, 4, "C-G# Cadence (m.35-36)"),
                "blh-fg": ("l", 21, 0, 4, "G7 Run Support (m.32-33)"),
            },
            "waves": [
                ("Oak Hollow Patterns", "l", [
                    ("cabbage", 460, None, "blh-a"),
                    ("jack", 700, None, "blh-f"),
                    ("frog", 930, None, "blh-e"),
                    ("soldier", 1150, None, "blh-g"),
                    ("horse", 1360, None, "blh-c"),
                    ("mummy", 1560, None, "blh-fg"),
                ]),
                ("Deep Root Cadence", "l", [
                    ("frog", 450, None, "blh-a"),
                    ("crow", 690, None, "blh-f"),
                    ("skeleton", 920, None, "blh-e"),
                    ("jack", 1150, 1, "blh-g"),
                    ("cabbage", 1350, None, "blh-c"),
                    ("hedge", 1560, None, "blh-fg"),
                ]),
                ("Ancient Trunk", "l", [
                    ("mummy", 460, None, "blh-a"),
                    ("horse", 710, None, "blh-f"),
                    ("crow", 940, None, "blh-e"),
                    ("skeleton", 1160, None, "blh-g"),
                    ("soldier", 1360, None, "blh-c"),
                    ("mummy", 1570, None, "blh-fg"),
                ]),
            ],
        },
        # Level 6: Stormy C-Section l->r->l->r (m.61-76), 8 phrases x 2 = 16 foes
        {
            "n": 6,
            "name": "Dark Pine Ravine",
            "setting": "pineravine",
            "hand": "l",
            "idea": "Stormy A Minor C-section: pulsing bass & dramatic right hand chords (m.61-76)",
            "letters": False,
            "pace": 1.05,
            "phrases": {
                "clh-a4": ("l", 41, 0, 6, "A Pedal (m.61)"),
                "clh-d":  ("l", 41, 30, 6, "Dm-A Pedal (m.66)"),
                "clh-bb": ("l", 41, 72, 6, "Bb Pedal (m.73)"),
                "clh-b":  ("l", 41, 90, 6, "B Pedal (m.76)"),
                "crh-1":  ("r", 33, 0, 4, "Dim Storm (m.62-63)"),
                "crh-2":  ("r", 33, 20, 3, "Storm Peak (m.72-73)"),
                "crh-3":  ("r", 33, 6, 4, "Am Fall (m.65-66)"),
                "crh-4":  ("r", 33, 28, 3, "Am Cadence (m.76-77)"),
            },
            "waves": [
                ("Pulsing A Pedal (Left Hand)", "l", [
                    ("soldier", 460, None, "clh-a4"),
                    ("horse", 710, None, "clh-bb"),
                    ("jack", 960, None, "clh-b"),
                    ("mummy", 1200, None, "clh-a4"),
                ]),
                ("Storm Chords (Right Hand)", "r", [
                    ("mummy", 460, None, "crh-1"),
                    ("horse", 710, None, "crh-2"),
                    ("crow", 950, None, "crh-3"),
                    ("skeleton", 1190, None, "crh-4"),
                ]),
                ("Bass Drumroll (Left Hand)", "l", [
                    ("hedge", 460, None, "clh-d"),
                    ("bigmummy", 720, None, "clh-bb"),
                    ("operaghost", 970, 2, "clh-b"),
                    ("horse", 1210, None, "clh-d"),
                ]),
                ("Ravine Echoes (Right Hand)", "r", [
                    ("crow", 460, None, "crh-1"),
                    ("bigmummy", 710, None, "crh-2"),
                    ("hedge", 960, None, "crh-3"),
                    ("soldier", 1200, None, "crh-4"),
                ]),
            ],
        },
        # Level 7: Stormy C-Section r->l->r->l (m.63-77), 8 phrases x 2 = 16 foes
        {
            "n": 7,
            "name": "Firefly Brook",
            "setting": "fireflybrook",
            "hand": "r",
            "idea": "Stormy A Minor C-section: dramatic chords & chromatic bass chords (m.63-77)",
            "letters": False,
            "pace": 1.08,
            "phrases": {
                "c7r-1":  ("r", 33, 2, 4, "G#7 Clash (m.63-64)"),
                "c7r-2":  ("r", 33, 11, 4, "Am Answer (m.67-68)"),
                "c7r-3":  ("r", 33, 23, 4, "Neapolitan (m.74-75)"),
                "c7r-4":  ("r", 33, 28, 3, "Am Resolve (m.76-77)"),
                "c7l-a1": ("l", 41, 48, 6, "Low A Octave (m.69)"),
                "c7l-ds": ("l", 41, 36, 6, "D#-A Tension (m.67)"),
                "c7l-bb": ("l", 41, 78, 6, "Bb Bass (m.74)"),
                "c7l-b":  ("l", 41, 90, 7, "B-C Bass (m.76-77)"),
            },
            "waves": [
                ("Dramatic Treble (Right Hand)", "r", [
                    ("frog", 460, None, "c7r-1"),
                    ("operaghost", 710, None, "c7r-2"),
                    ("horse", 960, None, "c7r-3"),
                    ("hedge", 1200, 1, "c7r-4"),
                ]),
                ("Brook Pedal (Left Hand)", "l", [
                    ("frog", 460, None, "c7l-a1"),
                    ("skeleton", 710, None, "c7l-bb"),
                    ("mummy", 960, None, "c7l-b"),
                    ("horse", 1200, None, "c7l-a1"),
                ]),
                ("Final Flare (Right Hand)", "r", [
                    ("bigmummy", 460, None, "c7r-1"),
                    ("operaghost", 710, None, "c7r-2"),
                    ("horse", 960, None, "c7r-3"),
                    ("hedge", 1200, 2, "c7r-4"),
                ]),
                ("Shadow Bass (Left Hand)", "l", [
                    ("skeleton", 460, None, "c7l-ds"),
                    ("bigmummy", 720, None, "c7l-bb"),
                    ("operaghost", 970, None, "c7l-b"),
                    ("crow", 1210, 1, "c7l-ds"),
                ]),
            ],
        },
        # Level 8: Fast Runs B-section 4/8-note chunks r->l->r->l (m.25-34), 9 phrases x 2 = 18 foes
        {
            "n": 8,
            "name": "Crumbling Ruins",
            "setting": "ruinglade",
            "hand": "r",
            "idea": "Fast runs (m.25-34) in 4-note and 8-note MusicXML beam groups, both hands",
            "letters": False,
            "pace": 1.1,
            "phrases": {
                "fr-r1": ("r", 17, 32, 4, "Leap 4 (m.32)"),
                "fr-r2": ("r", 17, 36, 4, "Climb 4 (m.32)"),
                "fr-r3": ("r", 17, 44, 4, "Sky 4 (m.33)"),
                "fr-r4": ("r", 17, 48, 8, "Cascade 8 (m.33)"),
                "fr-r5": ("r", 17, 52, 8, "Scale-Run 8 (m.33-34)"),
                "fr-l1": ("l", 20, 6, 6, "F Drive 6 (m.25)"),
                "fr-l2": ("l", 20, 36, 6, "Dm Roll 6 (m.30)"),
                "fr-l3": ("l", 20, 42, 6, "G-F Bounce 6 (m.31)"),
                "fr-l4": ("l", 21, 0, 4, "G7 Turn 4 (m.32-33)"),
            },
            "waves": [
                ("Broken Octaves (Right Hand)", "r", [
                    ("soldier", 450, None, "fr-r1"),
                    ("horse", 690, None, "fr-r2"),
                    ("crow", 920, None, "fr-r3"),
                    ("operaghost", 1160, None, "fr-r4"),
                    ("skeleton", 1390, 1, "fr-r5"),
                ]),
                ("Driving Bass (Left Hand)", "l", [
                    ("bigmummy", 460, None, "fr-l1"),
                    ("horse", 710, None, "fr-l2"),
                    ("hedge", 960, None, "fr-l3"),
                    ("jack", 1200, None, "fr-l4"),
                ]),
                ("Double Cascade (Right Hand)", "r", [
                    ("operaghost", 460, None, "fr-r1"),
                    ("bigmummy", 710, None, "fr-r2"),
                    ("hedge", 950, None, "fr-r3"),
                    ("crow", 1190, 2, "fr-r4"),
                    ("soldier", 1420, None, "fr-r5"),
                ]),
                ("Alberti Sprint (Left Hand)", "l", [
                    ("horse", 460, None, "fr-l1"),
                    ("hedge", 710, None, "fr-l2"),
                    ("bigmummy", 960, None, "fr-l3"),
                    ("operaghost", 1200, 1, "fr-l4"),
                ]),
            ],
        },
        # Level 9: Moonlight Clearing l->r->l->r (m.28-36 & m.61-76), 9 phrases x 2 = 18 foes
        {
            "n": 9,
            "name": "Moonlight Clearing",
            "setting": "moonravine",
            "hand": "l",
            "idea": "Repeated-bass groups & 32nd-note chromatic turns (m.28-36 & m.61-76)",
            "letters": False,
            "pace": 1.14,
            "phrases": {
                "mr-l1": ("l", 41, 0, 6, "A2 Pulse 6 (m.61)"),
                "mr-l2": ("l", 41, 42, 6, "E7 Pulse 6 (m.68)"),
                "mr-l3": ("l", 41, 72, 6, "Bb Pulse 6 (m.73)"),
                "mr-l4": ("l", 41, 90, 6, "B Pulse 6 (m.76)"),
                "mr-r1": ("r", 17, 32, 8, "G-Climb 8 (m.32)"),
                "mr-r2": ("r", 17, 48, 4, "Drop 4 (m.33)"),
                "mr-r3": ("r", 17, 52, 4, "Turn 4 (m.33)"),
                "mr-r4": ("r", 17, 80, 8, "Chromatic 8 (m.36)"),
                "mr-r5": ("r", 17, 16, 6, "Turnback 6 (m.28)"),
            },
            "waves": [
                ("Moonlit Pedal (Left Hand)", "l", [
                    ("skeleton", 460, None, "mr-l1"),
                    ("operaghost", 710, None, "mr-l3"),
                    ("bigmummy", 960, None, "mr-l4"),
                    ("hedge", 1200, None, "mr-l1"),
                ]),
                ("32nd-Note Flight (Right Hand)", "r", [
                    ("crow", 450, None, "mr-r1"),
                    ("operaghost", 690, None, "mr-r2"),
                    ("horse", 930, None, "mr-r3"),
                    ("hedge", 1170, None, "mr-r4"),
                    ("bigmummy", 1400, 1, "mr-r5"),
                ]),
                ("Twin Moon Surge (Left Hand)", "l", [
                    ("horse", 460, None, "mr-l2"),
                    ("bigmummy", 720, None, "mr-l3"),
                    ("skeleton", 970, 2, "mr-l4"),
                    ("operaghost", 1210, None, "mr-l2"),
                ]),
                ("Silver Turnaround (Right Hand)", "r", [
                    ("operaghost", 460, None, "mr-r1"),
                    ("horse", 700, None, "mr-r2"),
                    ("crow", 940, None, "mr-r3"),
                    ("hedge", 1180, None, "mr-r4"),
                    ("bigmummy", 1410, None, "mr-r5"),
                ]),
            ],
        },
        # Level 10: Thornwood Edge r->l->r->l (m.25-36 & m.66-74), 9 phrases x 2 = 18 foes
        {
            "n": 10,
            "name": "The Thornwood Edge",
            "setting": "thornwood",
            "hand": "r",
            "idea": "Full fast-run gauntlet: 8-note B-section runs & C-section bass chords (m.25-74)",
            "letters": False,
            "pace": 1.18,
            "phrases": {
                "tw-r1": ("r", 17, 36, 8, "Alberti Rush 8 (m.32)"),
                "tw-r2": ("r", 17, 44, 8, "High C6 Rush 8 (m.33)"),
                "tw-r3": ("r", 17, 8, 8, "Bb5 Cascade 8 (m.26-27)"),
                "tw-r4": ("r", 17, 52, 8, "Scale Drop 8 (m.33-34)"),
                "tw-r5": ("r", 17, 4, 4, "F-E Grace 4 (m.25-26)"),
                "tw-l1": ("l", 41, 30, 6, "D-A Pulse 6 (m.66)"),
                "tw-l2": ("l", 41, 36, 6, "D#-A Pulse 6 (m.67)"),
                "tw-l3": ("l", 41, 72, 6, "Bb Pulse 6 (m.73)"),
                "tw-l4": ("l", 22, 3, 4, "Cadence Chords 4 (m.35-36)"),
            },
            "waves": [
                ("Brambles of Speed (Right Hand)", "r", [
                    ("horse", 450, None, "tw-r1"),
                    ("operaghost", 690, None, "tw-r2"),
                    ("crow", 930, None, "tw-r3"),
                    ("hedge", 1170, None, "tw-r4"),
                    ("skeleton", 1400, 2, "tw-r5"),
                ]),
                ("Thorns Below (Left Hand)", "l", [
                    ("bigmummy", 460, None, "tw-l1"),
                    ("hedge", 710, None, "tw-l3"),
                    ("operaghost", 960, None, "tw-l4"),
                    ("horse", 1200, None, "tw-l1"),
                ]),
                ("Gate to the Glade (Right Hand)", "r", [
                    ("operaghost", 460, None, "tw-r1"),
                    ("bigmummy", 710, None, "tw-r2"),
                    ("hedge", 960, None, "tw-r3"),
                    ("horse", 1200, 1, "tw-r4"),
                    ("crow", 1430, None, "tw-r5"),
                ]),
                ("Root Storm (Left Hand)", "l", [
                    ("hedge", 460, None, "tw-l2"),
                    ("operaghost", 710, None, "tw-l3"),
                    ("bigmummy", 960, None, "tw-l4"),
                    ("skeleton", 1200, 1, "tw-l2"),
                ]),
            ],
        },
    ]

    levels = []
    for sp in specs:
        built_phrases: dict[str, dict] = {}
        for pid, (hand, run_idx, start, count, pname) in sp["phrases"].items():
            built_phrases[pid] = slice_rest_free_run(runs, hand, run_idx, start, count, pname)

        seen_midis = {}
        for pid, ph in built_phrases.items():
            key = (ph["hand"], ph["_midis"])
            if key in seen_midis:
                raise ValueError(f"L{sp['n']}: duplicate note sequence between {seen_midis[key]} and {pid}")
            seen_midis[key] = pid

        waves = make_waves(sp["waves"], prefer_two_wave0=(sp["n"] == 1))

        phrase_counts = Counter()
        prev_at = -1
        hand_switches = 0
        prev_hand = None
        for wi, w in enumerate(waves):
            if not (2 <= len(w["foes"]) <= 3):
                raise ValueError(f"L{sp['n']} wave {wi} has {len(w['foes'])} foes; expected 2..3")
            if wi == 0 and w["at"] != 0:
                raise ValueError(f"L{sp['n']} wave 0 must start at at=0")
            if wi > 0 and w["at"] - prev_at < 600:
                raise ValueError(f"L{sp['n']} wave {wi} checkpoint {w['at']} too close to {prev_at}")
            prev_at = w["at"]
            if prev_hand is not None and w["hand"] != prev_hand:
                hand_switches += 1
            prev_hand = w["hand"]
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

        if hand_switches > 1:
            raise ValueError(f"L{sp['n']} has {hand_switches} hand switches; max allowed is 1")

        for pid in built_phrases:
            if phrase_counts[pid] < 2:
                raise ValueError(f"L{sp['n']} phrase {pid} only appeared {phrase_counts[pid]} times; expected >= 2")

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
                "length": waves[-1]["at"] + 1200,
                "phrases": clean_phrases,
                "waves": waves,
                "_counts": dict(phrase_counts),
            }
        )

    # Stage 11 Maestro Boss: 12 exact 4-measure blocks preserving MusicXML rests & beams
    boss_specs = {
        "m-rh-1": ("r", 0, 3, "Theme Opening (m.0-3)"),
        "m-rh-2": ("r", 5, 8, "Theme Cadence (m.5-8)"),
        "m-rh-3": ("r", 10, 13, "Theme Echo (m.10-13)"),
        "m-rh-4": ("r", 28, 31, "F Major Cantabile (m.28-31)"),
        "m-rh-5": ("r", 61, 64, "Stormy C-Section I (m.61-64)"),
        "m-rh-6": ("r", 65, 68, "Stormy C-Section II (m.65-68)"),
        "m-lh-1": ("l", 8, 11, "Main Waltz Bass I (m.8-11)"),
        "m-lh-2": ("l", 9, 12, "Main Waltz Bass II (m.9-12)"),
        "m-lh-3": ("l", 24, 27, "F Major Alberti I (m.24-27)"),
        "m-lh-4": ("l", 28, 31, "F Major Alberti II (m.28-31)"),
        "m-lh-5": ("l", 32, 35, "B-Section Drive Bass (m.32-35)"),
        "m-lh-6": ("l", 75, 78, "C-Section Finale Bass (m.75-78)"),
    }
    boss_phrases = {}
    for pid, (hand, m0, m1, pname) in boss_specs.items():
        ph = slice_boss_measures(timeline, hand, m0, m1, pname)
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
            "bossDeck": [{"id": pid, "hand": boss_phrases[pid]["hand"]} for pid in boss_specs],
            "waves": [
                {
                    "name": "The Maestro's Shadow",
                    "hand": "r",
                    "foes": [{"kind": "maestro", "at": 920, "notes": ["m-rh-1"]}],
                }
            ],
        }
    )

    for L in levels:
        counts = L.pop("_counts", None)
        if counts:
            print(
                f"L{L['n']:>2} ({L['setting']:<12}): {len(L['phrases'])} phrases, "
                f"{sum(counts.values())} foes, rep={min(counts.values())}..{max(counts.values())}"
            )
        else:
            print(f"L{L['n']:>2} ({L['setting']:<12}): BOSS {len(L['bossDeck'])} 4-measure passages")

    return {
        "v": 1,
        "campaign": "furelise",
        "title": "Für Elise: The Enchanted Forest",
        "about": "10 Woodland Levels + Maestro Boss Clearing, rest-free partials with exact MusicXML beaming from fur-elise-beethoven.mxl.",
        "levels": levels,
    }


def main() -> int:
    mxl_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_MXL
    parsed = parse_mxl_structured(mxl_path)
    out = build_campaign(parsed)
    text = json.dumps(out, indent=2, ensure_ascii=False) + "\n"
    if "\u2014" in text:
        raise ValueError("Disallowed em dash detected in output!")
    OUT_JSON.write_text(text, encoding="utf8")
    print(f"Wrote {OUT_JSON} cleanly from {mxl_path.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
