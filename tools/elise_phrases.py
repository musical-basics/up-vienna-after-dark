#!/usr/bin/env python3
"""Für Elise, cut into the game's phrases: Claude's own cut, from Lionel's MusicXML.

    python3 tools/elise_phrases.py              writes web/data/elise-levels.json
    python3 tools/elise_phrases.py --units      prints every phrase the music gives, hand by hand

The score is the only source of notes. It is read as written (repeats and both endings
played out, as a pianist plays them), each hand on its own staff, and cut by the music:

  1. never across a rest: where a hand is silent, its phrase ends;
  2. a slur is one phrase: it begins where a slur begins and ends where the slur ends;
  3. a long note that fills its bar to the barline is a cadence: the phrase ends on it;
  4. what is still longer than a level wants is cut where the music breathes most:
     at a leap, at a barline, where the score's beams break; never shorter than the
     level's shortest.

Each phrase keeps the score's own notation (its bars, beams, clefs, clef changes inside a
bar, slurs) as a small MusicXML of its own, which the cards engrave. Where Lionel has
marked a phrase reviewed (or edited it) in the Vienna Partials page of piano-fingering,
his cut wins over this one, as long as its notes are the score's at that place.
"""
import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MASTER = ROOT.parent.parent if ROOT.parent.name == "piano-adventure" else ROOT.parent
SCORE = MASTER / "piano-adventure/scores/to-sort-2026-12-02/fur-elise-beethoven.mxl"
PARTIALS = MASTER / "piano-fingering/data/vienna-partials/fur-elise.json"
OUT = ROOT / "web/data/elise-levels.json"

STEPS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
TOKEN = {"whole": "w", "half": "h", "quarter": "q", "eighth": "e", "16th": "s", "32nd": "t"}
ALTER_NAME = {-1: "b", 0: "", 1: "#"}
ACCIDENTAL = {-1: "flat", 0: "natural", 1: "sharp"}
SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"]
FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"]
HANDS = {"r": "1", "l": "2"}                       # the right hand is the upper staff


def key_sig_map(fifths):
    """Per-step alteration implied by a key signature (fifths > 0 sharps, < 0 flats)."""
    ks = {s: 0 for s in "CDEFGAB"}
    if fifths > 0:
        for s in SHARP_ORDER[:fifths]:
            ks[s] = 1
    elif fifths < 0:
        for s in FLAT_ORDER[:-fifths]:
            ks[s] = -1
    return ks
RANGE = {"r": (55, 127), "l": (0, 67)}            # what each hand may play in the game (config.js, hands)


# ------------------------------------------------------------------ reading --
def read_score(path):
    with zipfile.ZipFile(path) as z:
        name = None
        if "META-INF/container.xml" in z.namelist():
            c = ET.fromstring(z.read("META-INF/container.xml"))
            for el in c.iter():
                if el.tag.endswith("rootfile"):
                    name = el.get("full-path")
        if not name:
            name = next(n for n in z.namelist() if n.endswith(".xml") and not n.startswith("META-INF"))
        return ET.fromstring(z.read(name))


def midi_of(pitch):
    step, octave = pitch.findtext("step"), int(pitch.findtext("octave"))
    alter = int(float(pitch.findtext("alter") or 0))
    return 12 * (octave + 1) + STEPS[step] + alter, step, alter, octave


def measures_of(root):
    """Every measure: its notes (with all their notation), clef changes, barlines and length."""
    part = root.find("part")
    out, divisions, fifths, time, clefs, shift = [], 1, 0, (3, 8), {"1": ("G", 2), "2": ("F", 4)}, {"1": 0, "2": 0}
    for i, m in enumerate(part.findall("measure")):
        t, last_onset, notes, clef_at, shifts = 0, 0, [], [], []
        start_clefs = dict(clefs)
        left, right = {}, {}
        for el in m:
            if el.tag == "attributes":
                divisions = int(el.findtext("divisions") or divisions)
                if el.find("key/fifths") is not None:
                    fifths = int(el.findtext("key/fifths"))
                if el.find("time") is not None:
                    time = (int(el.findtext("time/beats")), int(el.findtext("time/beat-type")))
                for c in el.findall("clef"):
                    staff = c.get("number") or "1"
                    clefs[staff] = (c.findtext("sign"), int(c.findtext("line") or 0))
                    if t == 0 and not notes:
                        start_clefs[staff] = clefs[staff]
                    else:
                        clef_at.append((staff, t, clefs[staff]))
            elif el.tag == "backup":
                t -= int(el.findtext("duration"))
            elif el.tag == "forward":
                t += int(el.findtext("duration"))
            elif el.tag == "direction":
                o = el.find("direction-type/octave-shift")
                if o is not None:
                    staff = el.findtext("staff") or "1"
                    shifts.append((staff, t, o.get("type"), int(o.get("size") or 8)))
            elif el.tag == "barline":
                side = left if el.get("location") == "left" else right
                rep, end = el.find("repeat"), el.find("ending")
                if rep is not None:
                    side["repeat"] = rep.get("direction")
                if end is not None:
                    side["ending"] = ([int(x) for x in re.findall(r"\d+", end.get("number") or "")], end.get("type"))
            elif el.tag == "note":
                grace = el.find("grace") is not None
                chord = el.find("chord") is not None
                dur = 0 if grace else int(el.findtext("duration") or 0)
                onset = last_onset if chord else t
                staff = el.findtext("staff") or "1"
                n = {
                    "staff": staff, "voice": el.findtext("voice") or "1", "onset": onset, "dur": dur,
                    "grace": grace, "slash": grace and el.find("grace").get("slash") == "yes", "chord": chord,
                    "rest": el.find("rest") is not None, "type": el.findtext("type") or "", "dots": len(el.findall("dot")),
                    "beams": {b.get("number") or "1": b.text for b in el.findall("beam")},
                    "slurs": [(s.get("type"), s.get("number") or "1") for s in el.findall("notations/slur")],
                    "tuplet": [(u.get("type"), u.get("bracket")) for u in el.findall("notations/tuplet")],
                    "tm": (int(el.findtext("time-modification/actual-notes")), int(el.findtext("time-modification/normal-notes"))) if el.find("time-modification") is not None else None,
                    "tie": [x.get("type") for x in el.findall("tie")],
                }
                if not n["rest"]:
                    n["midi"], n["step"], n["alter"], n["octave"] = midi_of(el.find("pitch"))
                notes.append(n)
                if not chord:
                    last_onset = onset
                    if not grace:
                        t += dur
        length = max([n["onset"] + n["dur"] for n in notes] + [t, 0])
        out.append({
            "i": i, "number": m.get("number"), "divisions": divisions, "fifths": fifths, "time": time,
            "notes": notes, "clefs": start_clefs, "clef_at": clef_at, "shifts": shifts,
            "length": length, "left": left, "right": right,
        })
    return out


def play_order(measures):
    """The bars as they are played: repeats taken, each ending on its own pass."""
    order, i, pass_no, start, taken, n = [], 0, 1, 0, set(), len(measures)
    in_ending = None
    endings = {}
    for m in measures:                              # which ending a bar belongs to, from its start to its stop
        if m["left"].get("repeat") == "forward":
            in_ending = None                        # a new repeat closes an ending left open (bar 9's has no stop)
        if m["left"].get("ending"):
            in_ending = m["left"]["ending"][0]
        endings[m["i"]] = in_ending
        if m["right"].get("ending") or (m["left"].get("ending") and m["left"]["ending"][1] in ("stop", "discontinue")):
            in_ending = None
    while i < n:
        m = measures[i]
        e = endings[i]
        if e and pass_no not in e:
            i += 1
            continue
        if not e and order and endings[order[-1][0]] and order[-1][0] == i - 1:
            pass_no = 1                             # walked on out of the last ending: the next repeat counts from one again
        if m["left"].get("repeat") == "forward" and pass_no == 1:
            start = i
        order.append((i, pass_no))
        if m["right"].get("repeat") == "backward" and i not in taken:
            taken.add(i)
            pass_no += 1
            i = start
            continue
        i += 1
    return order


# ------------------------------------------------------------ one hand, played --
def _lead_rank(n):
    d = n["dur"] if n["dur"] > 0 else 10**9
    has_beams = 0 if n.get("beams") else 1
    v = int(n["voice"]) if str(n.get("voice", "")).isdigit() else 99
    return (d, has_beams, v)


def events_of(measures, order, hand):
    """The hand's notes in playing order, simultaneous notes as one event (deduplicated), rests as gaps."""
    staff, out, clock = HANDS[hand], [], 0
    active_shift = None
    for k, (mi, pass_no) in enumerate(order):
        m = measures[mi]
        clef_now = m["clefs"][staff]
        changes = sorted([(t, c) for s, t, c in m["clef_at"] if s == staff])
        shift_evs = sorted([(s[1], s[2]) for s in m["shifts"] if s[0] == staff], key=lambda x: x[0])
        notes = [n for n in m["notes"] if n["staff"] == staff]
        groups = []
        for n in notes:
            if n["rest"]:
                continue
            if n["tie"] and "stop" in n["tie"] and "start" not in n["tie"]:
                prev = next((e for e in reversed(out) if n["midi"] in e["midi"]), None)
                if prev:
                    prev["dur"] += n["dur"]
                continue
            same = next((g for g in groups if g["onset"] == n["onset"] and g["grace"] == n["grace"] and (n["chord"] or not n["grace"])), None)
            if same and (n["chord"] or not n["grace"]):
                same["notes"].append(n)
            else:
                groups.append({"onset": n["onset"], "grace": n["grace"], "notes": [n]})
        groups.sort(key=lambda g: (g["onset"], 0 if g["grace"] else 1))
        si = 0
        for gi, g in enumerate(groups):
            while si < len(shift_evs) and shift_evs[si][0] <= g["onset"]:
                typ = shift_evs[si][1]
                active_shift = None if typ == "stop" else typ
                si += 1
            clef = clef_now
            for t, c in changes:
                if t <= g["onset"]:
                    clef = c
            # Pick primary voice (shortest positive duration, preferring beamed voice) and deduplicate unison MIDI pitches
            ranked = sorted(g["notes"], key=_lead_rank)
            first = ranked[0]
            by_midi = {}
            for n in ranked:
                if n["midi"] not in by_midi:
                    by_midi[n["midi"]] = n
            ns = sorted(by_midi.values(), key=lambda n: n["midi"])
            out.append({
                "k": k, "mi": mi, "m": m["number"], "pass": pass_no, "onset": g["onset"], "at": clock + g["onset"],
                "dur": max(n["dur"] for n in g["notes"]), "grace": g["grace"], "midi": [n["midi"] for n in ns], "notes": ns,
                "lead": first, "clef": clef, "divisions": m["divisions"], "fifths": m["fifths"], "length": m["length"],
                "shift": active_shift,
            })
        while si < len(shift_evs):
            typ = shift_evs[si][1]
            active_shift = None if typ == "stop" else typ
            si += 1
        clock += m["length"]
    for a, b in zip(out, out[1:]):
        a["gap"] = b["at"] - (a["at"] + a["dur"]) if not b["grace"] else 0
    if out:
        out[-1]["gap"] = 1
    return out


def units_of(events, hand):
    """The phrases the music gives: rules 1 to 3."""
    units, cur, open_slur = [], [], {}
    for e in events:
        starts = [num for typ, num in e["lead"]["slurs"] if typ == "start"]
        if starts and cur and not open_slur:
            units.append(cur)
            cur = []
        cur.append(e)
        for typ, num in e["lead"]["slurs"]:
            if typ == "start":
                open_slur[num] = True
            elif typ == "stop":
                open_slur.pop(num, None)
        stops = [num for typ, num in e["lead"]["slurs"] if typ == "stop"]
        fills_bar = not e["grace"] and e["dur"] >= e["divisions"] and e["onset"] + e["dur"] >= e["length"]      # a quarter or more, to the barline
        if e["gap"] > 0 or (stops and not open_slur) or fills_bar:
            units.append(cur)
            cur = []
    if cur:
        units.append(cur)
    return units


def cut_score(a, b):
    """How well the music breathes between a and b: a leap, a barline, a beam that breaks."""
    s = abs(b["midi"][-1 if b["lead"]["staff"] == "1" else 0] - a["midi"][-1 if a["lead"]["staff"] == "1" else 0])
    if b["k"] != a["k"]:
        s += 3
    ba, bb = a["lead"]["beams"].get("1"), b["lead"]["beams"].get("1")
    if ba in (None, "end") and bb in (None, "begin"):
        s += 2
    return s


def split(unit, lo, hi):
    """Rule 4: the best way to cut a unit into parts lo to hi events long."""
    n = len(unit)
    if n <= hi:
        return [unit]
    best = {0: (0.0, [])}
    for j in range(1, n + 1):
        for i in range(max(0, j - hi), j - lo + 1):
            if i not in best:
                continue
            gain = best[i][0] + (cut_score(unit[i - 1], unit[i]) - 6 if i else 0)
            if j not in best or gain > best[j][0]:
                best[j] = (gain, best[i][1] + [(i, j)])
    if n not in best:
        return [unit[i:i + hi] for i in range(0, n, hi)]
    return [unit[i:j] for i, j in best[n][1]]


# ------------------------------------------------------------- the notation --
def token(e):
    dur = TOKEN.get(e["lead"]["type"], "s") if not e["grace"] else "t"
    dot = "." if e["lead"]["dots"] and not e["grace"] else ""
    return "+".join(f'{n["step"]}{ALTER_NAME[n["alter"]]}{n["octave"]}' for n in e["notes"]) + dur + dot


def clef_xml(c):
    return f"<clef><sign>{c[0]}</sign><line>{c[1]}</line></clef>"


def beams_for(phrase):
    """The score's beams, ended where the phrase ends and begun where it begins."""
    out = []
    for idx, e in enumerate(phrase):
        b = dict(e["lead"]["beams"])
        for num, v in list(b.items()):
            if "hook" in (v or ""):
                continue
            prev_in = idx > 0 and phrase[idx - 1]["k"] == e["k"] and num in phrase[idx - 1]["lead"]["beams"]
            next_in = idx + 1 < len(phrase) and phrase[idx + 1]["k"] == e["k"] and num in phrase[idx + 1]["lead"]["beams"]
            if v == "continue" and not prev_in and next_in:
                b[num] = "begin"
            elif v == "continue" and prev_in and not next_in:
                b[num] = "end"
            elif v == "continue" and not prev_in and not next_in:
                del b[num]
            elif v == "begin" and not next_in:
                del b[num]
            elif v == "end" and not prev_in:
                del b[num]
        out.append(b)
    return out


def xml_of(phrase, hand):
    """The phrase as the score writes it: its own bars, beams, clefs and slurs."""
    beams = beams_for(phrase)
    slur_ids = {}
    inside = set()
    for e in phrase:
        for typ, num in e["lead"]["slurs"]:
            if typ == "start":
                slur_ids[num] = e
            elif typ == "stop" and num in slur_ids:
                inside.add((id(slur_ids.pop(num)), num))
                inside.add((id(e), num))
    bars, cur, k = [], [], None
    for e, b in zip(phrase, beams):
        if e["k"] != k:
            cur = []
            bars.append(cur)
            k = e["k"]
        cur.append((e, b))
    first = phrase[0]
    clef = first["clef"]
    parts = ['<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name print-object="no">Piano</part-name></score-part></part-list><part id="P1">']
    shift_on = None
    for bi, bar in enumerate(bars):
        parts.append(f'<measure number="{bi + 1}">')
        if bi == 0:
            parts.append(f'<attributes><divisions>{first["divisions"]}</divisions><key><fifths>{first["fifths"]}</fifths></key><time print-object="no"><beats>3</beats><beat-type>8</beat-type></time>{clef_xml(clef)}</attributes>')
        ks = key_sig_map(bar[0][0]["fifths"])
        state = {}
        for e, b in bar:
            if e["clef"] != clef:
                clef = e["clef"]
                parts.append(f"<attributes>{clef_xml(clef)}</attributes>")
            want_shift = e["shift"]
            if want_shift != shift_on:
                if shift_on is not None:
                    parts.append('<direction><direction-type><octave-shift type="stop" size="8"/></direction-type></direction>')
                if want_shift == "down":
                    parts.append('<direction placement="above"><direction-type><octave-shift type="down" size="8"/></direction-type></direction>')
                elif want_shift == "up":
                    parts.append('<direction placement="below"><direction-type><octave-shift type="up" size="8"/></direction-type></direction>')
                shift_on = want_shift
            lead = e["lead"]
            for j, n in enumerate(e["notes"]):
                key = (n["step"], n["octave"])
                acc = ""
                if state.get(key, ks[n["step"]]) != n["alter"]:
                    acc = f'<accidental>{ACCIDENTAL[n["alter"]]}</accidental>'
                    state[key] = n["alter"]
                x = ["<note>"]
                if e["grace"]:
                    x.append('<grace slash="yes"/>' if lead["slash"] else "<grace/>")
                if j:
                    x.append("<chord/>")
                alter = f'<alter>{n["alter"]}</alter>' if n["alter"] else ""
                x.append(f'<pitch><step>{n["step"]}</step>{alter}<octave>{n["octave"]}</octave></pitch>')
                if not e["grace"]:
                    x.append(f'<duration>{lead["dur"]}</duration>')
                x.append(f'<voice>1</voice><type>{lead["type"]}</type>' + "<dot/>" * lead["dots"] + acc)
                if lead["tm"]:
                    x.append(f'<time-modification><actual-notes>{lead["tm"][0]}</actual-notes><normal-notes>{lead["tm"][1]}</normal-notes></time-modification>')
                if j == 0:
                    for num in sorted(b):
                        x.append(f'<beam number="{num}">{b[num]}</beam>')
                    nots = []
                    for typ, num in e["lead"]["slurs"]:
                        if (id(e), num) in inside:
                            nots.append(f'<slur type="{typ}" number="{num}"/>')
                    for typ, br in e["lead"]["tuplet"]:
                        nots.append(f'<tuplet type="{typ}"/>')
                    if nots:
                        x.append("<notations>" + "".join(nots) + "</notations>")
                x.append("</note>")
                parts.append("".join(x))
        if bi == len(bars) - 1:
            if shift_on is not None:
                parts.append('<direction><direction-type><octave-shift type="stop" size="8"/></direction-type></direction>')
            parts.append('<barline location="right"><bar-style>none</bar-style></barline>')
        parts.append("</measure>")
    parts.append("</part></score-partwise>")
    return "".join(parts)


# ---------------------------------------------------------- Lionel's own cut --
def reviewed_spans(path, events_by_hand):
    """Partials Lionel marked reviewed or edited: (hand, first index, last index) in the played events."""
    try:
        data = json.loads(Path(path).read_text())
    except (OSError, ValueError):
        return []
    spans = []
    for p in data.get("partials", []):
        if p.get("dropped") or not (p.get("reviewed") or p.get("edited")):
            continue
        hand = p.get("hand", "r")
        ev = events_by_hand.get(hand) or []
        want = [[m.group(0)] for m in re.finditer(r"[A-G][#b]?\d(?:\+[A-G][#b]?\d)*", p.get("text", ""))]
        midis = []
        for w in want:
            notes = []
            for nm in w[0].split("+"):
                mm = re.match(r"([A-G])([#b]?)(\d)", nm)
                notes.append(12 * (int(mm.group(3)) + 1) + STEPS[mm.group(1)] + {"#": 1, "b": -1, "": 0}[mm.group(2)])
            midis.append(sorted(notes))
        first_m = (p.get("measures") or [None])[0]
        for i in range(len(ev) - len(midis) + 1):
            if ev[i]["m"] == first_m and all(ev[i + j]["midi"] == midis[j] for j in range(len(midis))):
                spans.append((hand, i, i + len(midis) - 1, p.get("id")))
                break
        else:
            print(f"  (Lionel's {p.get('id')} is not the score's notes at bar {first_m}: left out)", file=sys.stderr)
    return spans


# ------------------------------------------------------------------ the levels --
SECTION = {"A": "the theme", "B": "the F major section", "C": "the A minor section"}

# what a creature can take: one pass of a phrase finishes it, even a golden one (hp x 1.5),
# for a wizard with the weakest fireball (4.5 of 5): hp * 1.5 * growth <= 4.5 * (notes + 1)
KINDS = {"mouse": 5, "bluerat": 5, "hedgehog": 10, "bat": 10, "soldier": 10, "scarecrow": 15, "crow": 15,
         "frog": 20, "jack": 20, "horse": 20, "snowman": 20, "skeleton": 25, "operaghost": 25, "bigmummy": 35}


def fits(kind, notes, level):
    return KINDS[kind] * 1.5 * (1 + 0.04 * (level - 1)) <= 4.5 * (notes + 1)


# each group is one phrase, sung by the creatures named, in the order the score gives the phrases
LEVELS = [
    {
        "n": 1, "name": "Meadow Gate", "setting": "meadowgate", "hand": "r", "letters": True, "pace": 1, "section": "A",
        "idea": "The theme, a few notes at a time",
        "take": [("r", (0, 1), (10, 1), (3, 6))],
        "groups": [
            ("The gate creaks open", ["mouse", "mouse", "mouse"]),
            ("Mice in the clover", ["mouse", "mouse", "hedgehog"]),
            ("Hedgehogs on the stile", ["hedgehog", "mouse", "hedgehog"]),
            ("Up from the long grass", ["mouse", "scarecrow", "hedgehog"]),
            ("The scarecrows turn their heads", ["scarecrow", "scarecrow", "mouse"]),
            ("Under the gate", ["hedgehog", "scarecrow", "mouse"]),
            ("The path into the trees", ["scarecrow", "hedgehog", "scarecrow"]),
        ],
    },
    {
        "n": 2, "name": "Brookside", "setting": "brook", "hand": "l", "letters": False, "pace": 0.95, "section": "A",
        "idea": "The broken chords under the theme",
        "take": [("l", (0, 1), (24, 2), (3, 6))],
        "groups": [
            ("Stepping stones", ["mouse", "mouse", "mouse"]),
            ("Rats along the bank", ["bluerat", "bluerat", "mouse"]),
            ("Bells over the water", ["bat", "mouse", "bat"]),
            ("Hedgehogs in the reeds", ["hedgehog", "bluerat", "hedgehog"]),
            ("Under the alders", ["bat", "hedgehog", "bluerat"]),
            ("Where the brook runs into the dark", ["frog", "bat", "frog"]),
        ],
    },
    {
        "n": 3, "name": "Willow Ford", "setting": "willowford", "hand": "r", "letters": False, "pace": 0.95, "section": "A",
        "idea": "The whole theme: the right hand, then the left",
        "take": [("r", (0, 1), (13, 1), (8, 10)), ("l", (10, 1), (13, 1), (3, 6))],
        "groups": [
            ("The willows wake", ["scarecrow", "scarecrow"]),
            ("Down to the water", ["hedgehog", "mouse"]),
            ("Bells in the branches", ["bat", "bat"]),
            ("The long phrase", ["frog", "scarecrow"]),
            ("Across the stones", ["hedgehog", "bluerat"]),
            ("Crows in the willows", ["crow", "crow"]),
            ("Frogs at the ford", ["frog", "frog"]),
            ("The left hand's turn", ["mouse", "mouse"]),
            ("Deep water", ["bluerat", "hedgehog"]),
            ("The far bank", ["bat", "mouse"]),
            ("Out of the willows", ["hedgehog", "bluerat"]),
        ],
    },
    # stage 2: the F major section and the A minor section, a step harder each time
    {
        "n": 4, "name": "Fern Hollow", "setting": "fernhollow", "hand": "r", "letters": False, "pace": 0.98, "section": "B", "even": True,
        "idea": "The first runs, six or seven notes at a time",
        "take": [("r", (25, 1), (33, 1), (5, 7))],
        "groups": [
            ("The fronds unfurl", ["hedgehog", "mouse", "crow"]),
            ("Mice under the ferns", ["mouse", "mouse", "mouse"]),
            ("Down the mossy bank", ["hedgehog", "bluerat", "mouse"]),
            ("Bats in the bracken", ["bat", "bat", "mouse"]),
            ("Hedgehogs on the log", ["hedgehog", "hedgehog", "mouse"]),
            ("Up the hollow", ["bluerat", "bat", "hedgehog"]),
            ("The ferns close behind", ["bat", "hedgehog", "bat"]),
        ],
    },
    {
        "n": 5, "name": "The Mill Race", "setting": "millrace", "hand": "l", "letters": False, "pace": 1.0, "section": "B", "even": True,
        "idea": "The left hand of the F major part",
        "take": [("l", (24, 2), (32, 1), (4, 6))],
        "recruit": {"phrasesOf": 3, "who": ["swordsman", "archer"]},  # level 3: its theme fragments are four notes or fewer (4 has none, #4009)
        "groups": [
            ("The wheel begins to turn", ["frog", "bluerat", "frog"]),
            ("Rats along the race", ["bluerat", "bluerat", "crow"]),
            ("Over the sluice gate", ["crow", "mouse", "crow"]),
            ("Frogs in the millpond", ["frog", "frog", "hedgehog"]),
            ("Under the wheel", ["bluerat", "mouse", "bat"]),
            ("Crows on the mill roof", ["crow", "crow", "bluerat"]),
            ("The race runs on", ["hedgehog", "crow", "bluerat"]),
        ],
    },
    {
        "n": 6, "name": "The Bramble Hedge", "setting": "bramble", "hand": "r", "letters": False, "pace": 1.02, "section": "C", "even": True,
        "idea": "The chords over the drumming A",
        "take": [("r", (62, 1), (77, 1), (3, 4))],
        "groups": [
            ("Thorns in the lantern light", ["hedgehog", "hedgehog", "scarecrow"]),
            ("Blackberries, and who eats them", ["frog", "crow", "frog"]),
            ("Scarecrows out of the kitchen garden", ["scarecrow", "hedgehog", "scarecrow"]),
            ("Crows in the briars", ["crow", "crow", "hedgehog"]),
            ("A gap in the hedge", ["scarecrow", "scarecrow"]),
            ("Through the thicket", ["hedgehog", "scarecrow", "bat"]),
            ("The scarecrow's corner", ["scarecrow", "frog", "crow"]),
            ("The hedge's end", ["frog", "scarecrow", "frog"]),
        ],
    },
    {
        "n": 7, "name": "Owl's Watch", "setting": "owlswatch", "hand": "l", "letters": False, "pace": 1.04, "section": "C", "even": True,
        "idea": "The repeated bass A, in bursts of six to twelve",
        "take": [("l", (61, 1), (77, 1), (4, 7))],
        "groups": [
            ("The owl opens one eye", ["bat", "crow", "bat"]),
            ("Something in the old oak", ["crow", "skeleton", "crow"]),
            ("Wings over the clearing", ["frog", "crow", "frog"]),
            ("Bones under the roots", ["skeleton", "bat", "skeleton"]),
            ("The owl's long stare", ["crow", "crow", "bat"]),
            ("Mice in the leaves", ["mouse", "bluerat", "mouse"]),
            ("The watch is over", ["bat", "mouse", "bat"]),
        ],
    },
    {
        "n": 8, "name": "The Woodcutter's Hut", "setting": "woodcutter", "hand": "r", "letters": False, "pace": 1.06, "section": "B", "even": True,
        "idea": "The thirty-second runs, eight to ten notes at a time",
        "take": [("r", (30, 1), (36, 1), (8, 10))],
        "groups": [
            ("The carved soldiers wake", ["soldier", "soldier", "soldier"]),
            ("Off the woodcutter's bench", ["horse", "soldier", "jack"]),
            ("Shavings on the floor", ["soldier", "scarecrow", "soldier"]),
            ("Crows on the woodpile", ["crow", "soldier", "crow"]),
            ("Out by the chopping block", ["scarecrow", "soldier", "scarecrow"]),
            ("The jacks spring up", ["jack", "horse", "jack"]),
            ("The rocking horses ride", ["horse", "jack", "horse"]),
        ],
    },
    {
        "n": 9, "name": "Misty Stair", "setting": "mistystair", "hand": "l", "letters": False, "pace": 1.08, "section": "C", "even": True,
        "idea": "The repeated bass A, longer: the longest left-hand level",
        "take": [("l", (61, 1), (77, 1), (9, 12))],
        "groups": [
            ("The first steps in the mist", ["frog", "horse", "frog"]),
            ("Ghosts on the landing", ["operaghost", "skeleton", "operaghost"]),
            ("The stair climbs into cloud", ["bigmummy", "operaghost", "bigmummy"]),
            ("A fiddler on every step", ["skeleton", "bigmummy", "skeleton"]),
            ("Voices in the fog", ["operaghost", "operaghost"]),
            ("Cold on the stones", ["jack", "frog", "jack"]),
            ("The top of the stair", ["skeleton", "frog", "skeleton"]),
        ],
    },
    {
        "n": 11, "name": "The Last Lantern", "setting": "lastlantern", "hand": "r", "letters": False, "pace": 1.1, "section": "B", "even": True,
        "idea": "The runs, then the repeated A: right hand, then left, one switch",
        "take": [("r", (31, 1), (36, 1), (10, 14)), ("l", (61, 1), (77, 1), (10, 14))],
        # level 3: its theme fragments are four notes or fewer (4 has none, #4009). Kept from when it was level 10, on the
        # fifth: recruitment stays every fifth level but this one, which moved to 11 (Lionel, #4021: "make that level 11")
        "recruit": {"phrasesOf": 3, "who": ["swordsman", "archer"], "kept": True},
        "groups": [
            ("The last lantern is lit", ["skeleton", "frog"]),
            ("Ghosts come to its light", ["operaghost", "jack", "operaghost"]),
            ("Horses out of the dark", ["horse", "skeleton", "horse"]),
            ("The runs again", ["operaghost", "frog"]),
            ("The left hand's turn", ["skeleton", "crow"]),
            ("Tall shadows", ["bigmummy", "skeleton", "bigmummy"]),
            ("Taller still", ["bigmummy", "operaghost", "bigmummy"]),
            ("Nearly there", ["frog", "operaghost"]),
            ("The music box's tune", ["skeleton", "skeleton"]),
            ("Into the clearing", ["operaghost", "crow", "operaghost"]),
        ],
    },
    # stage 3, past the Music Box: the forest beyond the clearing, longer phrases and stronger creatures each time,
    # still one hand at a time, the right more often than the left (Lionel, #4021: levels 12 to 19, the boss at 20)
    {
        "n": 12, "name": "Foxglove Bank", "setting": "foxglove", "hand": "r", "letters": False, "pace": 1.12, "section": "A", "even": True,
        "idea": "The theme comes back, four to eight notes at a time: a breath after the box",
        "take": [("r", (36, 1), (47, 1), (4, 8))],
        "groups": [
            ("Bells on the foxgloves", ["bat", "hedgehog", "bat"]),
            ("Something under the bank", ["crow", "soldier", "crow"]),
            ("Mice in the bells", ["mouse", "mouse", "bluerat"]),
            ("The bank grows steep", ["hedgehog", "bat", "hedgehog"]),
            ("Rats on the roots", ["bluerat", "bluerat"]),
            ("Toy soldiers lost in the grass", ["soldier", "soldier"]),
            ("Bats round the lantern", ["bat", "bat", "soldier"]),
            ("The theme comes home", ["hedgehog", "mouse"]),
            ("Over the top of the bank", ["bat", "hedgehog"]),
        ],
    },
    {
        "n": 13, "name": "The Badger Sett", "setting": "badgersett", "hand": "l", "letters": False, "pace": 1.14, "section": "B", "even": True,
        "idea": "The left hand of the F major part, six to twelve notes at a time",
        "take": [("l", (24, 2), (35, 1), (6, 12))],
        "groups": [
            ("The badgers stir", ["frog", "crow", "frog"]),
            ("Hedgehogs at the door", ["hedgehog", "hedgehog", "bat"]),
            ("Bats from the tunnels", ["bat", "bat", "hedgehog"]),
            ("Horses on the bank", ["horse", "frog", "horse"]),
            ("Crows on the spoil heap", ["crow", "scarecrow", "crow"]),
            ("Scarecrows in the barley", ["scarecrow", "crow", "scarecrow"]),
            ("Down the long tunnel", ["skeleton", "frog", "skeleton"]),
        ],
    },
    {
        "n": 14, "name": "Hollow Oak", "setting": "hollowoak", "hand": "r", "letters": False, "pace": 1.16, "section": "C", "even": True,
        "idea": "The chords over the drumming A, four to six at a time",
        "take": [("r", (62, 1), (77, 1), (4, 6))],
        "groups": [
            ("Something in the hollow", ["operaghost", "skeleton", "operaghost"]),
            ("Frogs in the roots", ["frog", "jack", "frog"]),
            ("Crows in the crown", ["crow", "crow", "crow"]),
            ("Ghosts in the heartwood", ["operaghost", "frog", "operaghost"]),
            ("Bats round the trunk", ["bat", "crow", "bat"]),
            ("The old oak groans", ["frog", "operaghost", "frog"]),
        ],
    },
    {
        "n": 15, "name": "Moonlit Tarn", "setting": "tarn", "hand": "r", "letters": False, "pace": 1.18, "section": "B", "even": True,
        "idea": "The runs of the F major part, twelve to sixteen notes at a time",
        "take": [("r", (25, 1), (36, 1), (12, 16))],
        # level 12: the theme's fragments, none of them longer than recruitment's four notes
        "recruit": {"phrasesOf": 12, "who": ["archer", "knight"]},
        "groups": [
            ("Moon on the water", ["bat", "hedgehog", "bat"]),
            ("Frogs on the lily pads", ["frog", "skeleton", "jack"]),
            ("A ghost on the far shore", ["skeleton", "operaghost"]),
            ("Bones in the reeds", ["skeleton", "jack"]),
            ("Jacks on the jetty", ["jack", "crow", "jack"]),
            ("Mist off the tarn", ["bat", "frog"]),
        ],
    },
    {
        "n": 16, "name": "The Standing Stones", "setting": "stones", "hand": "r", "letters": False, "pace": 1.2, "section": "C", "even": True,
        "idea": "The chords over the drumming A, longer, then the arpeggios up and down the keys",
        # the arpeggios climb to E7; a 61-key keyboard ends at C7, so only what stays at or under E6 is played here
        "take": [("r", (62, 1), (77, 1), (5, 8)), ("r", (79, 1), (84, 1), (6, 9), {"top": 88})],
        "groups": [
            ("A ring of stones", ["skeleton", "operaghost", "skeleton"]),
            ("Ghosts between them", ["operaghost", "skeleton", "operaghost"]),
            ("The fiddlers dance", ["skeleton", "jack", "skeleton"]),
            ("The tallest stone", ["bigmummy", "operaghost", "bigmummy"]),
            ("Crows on the lintel", ["crow", "crow"]),
            ("Up the stones and down", ["crow", "scarecrow"]),
            ("Out of the ring", ["scarecrow", "crow"]),
        ],
    },
    {
        "n": 17, "name": "The Charcoal Kiln", "setting": "kiln", "hand": "l", "letters": False, "pace": 1.22, "section": "C", "even": True,
        "idea": "The repeated bass A, twelve to sixteen at a time",
        "take": [("l", (61, 1), (77, 1), (12, 16))],
        "groups": [
            ("Smoke from the kiln", ["frog", "jack", "frog"]),
            ("Fiddlers by the fire", ["skeleton", "operaghost", "skeleton"]),
            ("The charcoal burners", ["bigmummy", "skeleton", "bigmummy"]),
            ("Sparks in the dark", ["skeleton", "frog", "skeleton"]),
            ("Horses at the woodstack", ["horse", "jack", "horse"]),
            ("The kiln burns low", ["operaghost", "horse", "operaghost"]),
        ],
    },
    {
        "n": 18, "name": "The Rope Bridge", "setting": "ropebridge", "hand": "r", "letters": False, "pace": 1.24, "section": "B", "even": True,
        "idea": "The long runs, then the left hand under them: one switch",
        "take": [("r", (25, 1), (40, 1), (18, 24)), ("l", (24, 2), (35, 1), (10, 14))],
        "groups": [
            ("The first plank", ["bat", "hedgehog"]),
            ("The ropes creak", ["skeleton", "crow"]),
            ("Halfway over", ["bigmummy", "crow"]),
            ("The bridge sways", ["skeleton", "scarecrow"]),
            ("Do not look down", ["crow", "bigmummy"]),
            ("The left hand's turn", ["skeleton", "crow"]),
            ("The river below", ["operaghost", "skeleton"]),
            ("Horses on the planks", ["jack", "horse"]),
            ("The far post", ["skeleton", "frog"]),
            ("Over at last", ["scarecrow", "skeleton"]),
        ],
    },
    {
        "n": 19, "name": "Frost Hollow", "setting": "frosthollow", "hand": "r", "letters": False, "pace": 1.26, "section": "C", "even": True,
        "idea": "The chords, then the repeated A at its longest: right hand, then left",
        "take": [("r", (62, 1), (77, 1), (6, 10)), ("l", (61, 1), (77, 1), (14, 20))],
        "groups": [
            ("Frost on the ferns", ["jack", "skeleton"]),
            ("Icicles in the branches", ["horse", "operaghost"]),
            ("Ice on the path", ["horse", "jack"]),
            ("Cold ghosts", ["bigmummy", "operaghost"]),
            ("The left hand's turn", ["skeleton", "frog"]),
            ("The frozen stream", ["operaghost", "horse"]),
            ("Tall in the snow", ["bigmummy", "bigmummy"]),
            ("Breath like smoke", ["skeleton", "operaghost"]),
            ("Something ticks ahead", ["frog", "skeleton"]),
            ("Toward the glade", ["operaghost", "skeleton"]),
        ],
    },
]
# the bosses: each plays four bars at a time, in any order, a hand at a time. Each passage is four
# whole bars that never cross a rest, all of the hand's notes in them. The Music Box was level 11
# and is level 10 now (Lionel, #4021), as strong as it was there (strength); no recruitment after it,
# that is the Last Lantern's, now level 11. The Cuckoo Clock at 20 plays longer passages, and more of them
BOSSES = [
    {
        "n": 10, "name": "The Music Box Clearing", "setting": "musicbox", "hand": "r", "letters": False, "pace": 1, "section": "X",
        "idea": "Four bars at a time, out of order: right hand, then left, switching every four or five passages",
        "kind": "musicbox", "title": "The Music Box", "strength": 11, "recruit": False,
        "bars": [("r", 25), ("r", 29), ("r", 62), ("r", 66), ("r", 70), ("r", 74), ("l", 25), ("l", 61), ("l", 69), ("l", 73)],
        "most": 30,                                     # notes in a passage: no more than his mana can pay for
        "mana": 0.5,                                    # a note's share of a fireball's mana; a whole passage gives it back
    },
    {
        "n": 20, "name": "Cuckoo Clock Glade", "setting": "cuckoo", "hand": "r", "letters": False, "pace": 1, "section": "Y",
        "idea": "Four bars at a time, out of order, the runs among them: right hand, then left, switching every three or four",
        "kind": "cuckoo", "title": "The Cuckoo Clock", "recruit": False,
        "bars": [("r", 27), ("r", 30), ("r", 35), ("r", 64), ("r", 68), ("r", 72), ("l", 26), ("l", 63), ("l", 67), ("l", 71)],
        "most": 40,
        "mana": 0.4,
    },
]
# a note's share of a fireball's mana, where a level says "even": a creature costs about what one of
# Vienna's does (three or four notes), however long its phrase; the long runs would otherwise leave him dry
EVEN = 3.5
LEAST = 3                                           # a slurred pair is a sigh between phrases, not one to play alone


def index_of(order, measures, at):
    number, pass_no = at
    for k, (mi, p) in enumerate(order):
        if measures[mi]["number"] == str(number) and p == pass_no:
            return k
    raise SystemExit(f"bar {number} is not played on pass {pass_no}")


def name_of(phrase):
    bars = []
    for e in phrase:
        if e["m"] not in bars:
            bars.append(e["m"])
    letters = " ".join("+".join(n["step"] + {1: "♯", -1: "♭", 0: ""}[n["alter"]] for n in e["notes"]) for e in phrase)
    where = f"Bar {bars[0]}" if len(bars) == 1 else f"Bars {bars[0]} to {bars[-1]}"
    return f"{where}: {letters}"


def signature(phrase):
    return tuple(tuple(e["midi"]) for e in phrase)          # the same notes in another rhythm are the same phrase to play


def build(args):
    root = read_score(args.score)
    measures = measures_of(root)
    order = play_order(measures)
    events = {h: events_of(measures, order, h) for h in HANDS}
    spans = reviewed_spans(args.partials, events)
    cuts = {}
    for h in HANDS:
        cuts[h] = {}
        for lo_hi in {t[3] for L in LEVELS for t in L["take"]} | {(3, 6)}:
            units = units_of(events[h], h)
            out = []
            for u in units:
                own = [s for s in spans if s[0] == h and any(events[h].index(e) in range(s[1], s[2] + 1) for e in u)]
                if own:
                    out.append(u)                          # Lionel's cut decides here (below)
                else:
                    out.extend(split(u, *lo_hi))
            for s in spans:
                if s[0] == h:
                    first, last = events[h][s[1]], events[h][s[2]]
                    out = [p for p in out if not (p[0]["at"] <= last["at"] and p[-1]["at"] >= first["at"])]
                    out.append(events[h][s[1]:s[2] + 1])
            out.sort(key=lambda p: p[0]["at"])
            cuts[h][lo_hi] = out
    if args.units:
        for h in HANDS:
            print(f"--- {h}")
            for p in cuts[h][(3, 6)]:
                print(f'  {p[0]["m"]}.{p[0]["pass"]} {" ".join(token(e) for e in p)}')
        return None

    levels = []
    for spec in LEVELS:
        phrases, groups = {}, []
        for t in spec["take"]:
            hand, a, b, lo_hi = t[:4]
            top = (t[4] if len(t) > 4 else {}).get("top", 127)
            ka, kb = index_of(order, measures, a), index_of(order, measures, b)
            seen = {}
            for p in cuts[hand][lo_hi]:
                if not (ka <= p[0]["k"] and p[-1]["k"] <= kb):
                    continue
                lo, hi = RANGE[hand][0], min(RANGE[hand][1], top)
                if len(p) < LEAST or any(m < lo or m > hi for e in p for m in e["midi"]):
                    continue                                 # out of this hand's reach in the game (its keys move him)
                sig = signature(p)
                if sig in seen:
                    continue
                pid = f'{hand}{p[0]["m"]}{"" if p[0]["pass"] == 1 else "b"}-{p[0]["onset"]}'
                seen[sig] = pid
                phrases[pid] = {
                    "text": " ".join(token(e) for e in p), "hand": hand, "name": name_of(p), "xml": xml_of(p, hand),
                    "src": [{"m": e["m"], "pass": e["pass"], "at": e["onset"], "midi": e["midi"], "grace": e["grace"]} for e in p],
                }
                groups.append((hand, pid, sum(len(e["midi"]) for e in p)))
        if len(groups) != len(spec["groups"]):
            raise SystemExit(f'level {spec["n"]}: the score gives {len(groups)} phrases, the plan has {len(spec["groups"])} groups')
        waves = []
        for gi, ((hand, pid, notes), (title, kinds)) in enumerate(zip(groups, spec["groups"])):
            foes = []
            for j, kind in enumerate(kinds):
                if not fits(kind, notes, spec["n"]):
                    raise SystemExit(f'level {spec["n"]} {title}: a {kind} would outlive one pass of {notes} notes')
                foe = {"kind": kind, "at": [820, 1060, 1300][j] + (gi % 3) * 40, "notes": [pid]}
                if j == 1 and gi % 2 == 1:
                    foe["up"] = 1
                foes.append(foe)
            wave = {"name": title, "foes": foes}
            if len(spec["take"]) > 1:
                wave["hand"] = hand
            waves.append(wave)
        level = {
            "n": spec["n"], "name": spec["name"], "setting": spec["setting"], "hand": spec["hand"], "section": spec["section"],
            "idea": spec["idea"], "letters": spec["letters"], "pace": spec["pace"],
            "names": [phrases[pid]["name"].split(": ")[1] for _, pid, _ in groups[:4]],
            "phrases": phrases, "waves": waves,
        }
        if spec.get("even"):
            per = [notes for (_, _, notes), (_, kinds) in zip(groups, spec["groups"]) for _ in kinds]
            level["mana"] = min(1, round(EVEN * len(per) / sum(per), 2))
            level["whole"] = True     # a note is a phrase's share of its creature, whoever plays: the last one finishes it
        if spec.get("recruit"):
            level["recruit"] = spec["recruit"]     # the recruits sing short tunes: a level whose phrases are short enough
        levels.append(level)
    levels += [boss_level(b, measures, order, events) for b in BOSSES]
    levels.sort(key=lambda L: L["n"])
    digest = hashlib.sha256(Path(args.score).read_bytes()).hexdigest()
    return {
        "v": 1,
        "about": "Für Elise for Vienna After Dark, Claude's cut. Written by tools/elise_phrases.py from Lionel's MusicXML; do not edit by hand, run the tool. Every note is the score's: src says where (bar, pass through the repeats, onset in divisions).",
        "piece": "Für Elise",     # the cards' labels say where a passage is: "Für Elise, bars 30 to 32"
        "score": {"file": "piano-adventure/scores/to-sort-2026-12-02/fur-elise-beethoven.mxl", "sha256": digest},
        "reviewed": [s[3] for s in spans],
        "levels": levels,
    }


def passage(spec_bar, hand, measures, order, events, most):
    """Four whole bars of one hand, from the barline: never across a rest, every note the score's."""
    ka = index_of(order, measures, (spec_bar, 1))
    bars = [measures[order[ka + i][0]]["number"] for i in range(4)]
    if bars != [str(spec_bar + i) for i in range(4)]:
        raise SystemExit(f"{hand} bars {spec_bar}: the four bars after it are {bars}, not one after the other")
    p = [e for e in events[hand] if ka <= e["k"] <= ka + 3]
    if not p or p[0]["onset"] != 0 or p[0]["k"] != ka or p[-1]["k"] != ka + 3:
        raise SystemExit(f"{hand} bars {spec_bar}: does not fill its four bars")
    if any(e["gap"] > 0 for e in p[:-1]):
        raise SystemExit(f"{hand} bars {spec_bar}: there is a rest inside")
    lo, hi = RANGE[hand]
    if any(m < lo or m > hi for e in p for m in e["midi"]):
        raise SystemExit(f"{hand} bars {spec_bar}: out of the hand's reach in the game")
    if sum(len(e["midi"]) for e in p) > most:
        raise SystemExit(f"{hand} bars {spec_bar}: more than {most} notes")
    # a beam carried over a barline cannot be drawn on a card of whole bars: such a passage is not one
    if any(e["k"] != f["k"] and e["lead"]["beams"].get("1") in ("begin", "continue") for e, f in zip(p, p[1:])):
        raise SystemExit(f"{hand} bars {spec_bar}: a beam runs over a barline inside it")
    return p


def boss_level(spec, measures, order, events):
    phrases, ids = {}, {"r": [], "l": []}
    for hand, first in spec["bars"]:
        p = passage(first, hand, measures, order, events, spec["most"])
        pid = f'{hand}{p[0]["m"]}-bars'
        phrases[pid] = {
            "text": " ".join(token(e) for e in p), "hand": hand, "name": name_of(p), "xml": xml_of(p, hand),
            "src": [{"m": e["m"], "pass": e["pass"], "at": e["onset"], "midi": e["midi"], "grace": e["grace"]} for e in p],
        }
        ids[hand].append(pid)
    level = {
        "n": spec["n"], "name": spec["name"], "setting": spec["setting"], "hand": spec["hand"], "section": spec["section"],
        "idea": spec["idea"], "letters": spec["letters"], "pace": spec["pace"], "mana": spec["mana"],
        "names": [f'{"Right" if h == "r" else "Left"} hand: bars {", ".join(pid[1:].split("-")[0] for pid in ids[h])}' for h in "rl"],
        "phrases": phrases,
        # the wave names the right hand's passages; the boss itself takes the left hand's when it turns (bosses/music-box.js)
        "waves": [{"name": spec["title"], "foes": [{"kind": spec["kind"], "at": 900, "notes": ids["r"], "plain": True}]}],
    }
    if "strength" in spec:
        level["strength"] = spec["strength"]     # as strong as this level number (core.js grows creatures by it)
    if "recruit" in spec:
        level["recruit"] = spec["recruit"]       # false: no recruitment after it, whatever its number
    return level


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--score", default=str(SCORE))
    ap.add_argument("--partials", default=str(PARTIALS))
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--units", action="store_true", help="print the phrases and stop")
    args = ap.parse_args()
    data = build(args)
    if data is None:
        return
    Path(args.out).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    for L in data["levels"]:
        n = sum(len(w["foes"]) for w in L["waves"])
        print(f'level {L["n"]} {L["name"]}: {len(L["phrases"])} phrases, {len(L["waves"])} groups, {n} creatures')


if __name__ == "__main__":
    main()
