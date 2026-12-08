#!/usr/bin/env python3
"""Feux follets, cut into the game's phrases: Claude's own cut, from Lionel's MusicXML.

    python3 tools/feux_phrases.py                       writes web/data/feux-levels.json
    python3 tools/feux_phrases.py --try r 16 18 3 4      prints what bars 16 to 18 of the right hand give, 3 to 4 long
    python3 tools/feux_phrases.py --try l 53 56 6 9 single

Liszt's Transcendental Etude No. 5 (S. 139), "Feux follets", will-o'-the-wisps. The score is the only source of notes:
it is read as written, each hand on its own staff, and cut by the music as Für Elise is (tools/elise_phrases.py, whose
reading and cutting this tool shares): never across a rest, a slur is one phrase, a long note to the barline ends one,
and what is still longer than a level wants is cut where the music breathes most. Each phrase keeps the score's own
notation (its bars, beams, clefs, slurs and eighth-higher signs) as a small MusicXML of its own, which the cards engrave.

One hand at a time, as everywhere in the game: the right hand at G3 and above, the left at G4 and below, and both on a
61-key keyboard (C2 to C7). A level takes its phrases from the bars it names, in one hand, and keeps those that fit
the hand and the level's own rule: single notes only, or double notes (two keys at once), or the chords too. Of what
the score gives there, it plays as many as it has waves, spread evenly from the first bar to the last; a phrase
played twice in the score (the same notes) is one phrase.

It is one of the hardest pieces there is: the way in is gentle (a few notes at a time, slowly, the simplest bars,
single notes long before double notes) and grows toward whole passages and the double-note chromatic runs at the end.
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from elise_phrases import (read_score, measures_of, play_order, events_of, units_of, split, beams_for,  # noqa: E402
                           signature, key_sig_map, STEPS, TOKEN, ACCIDENTAL)

ROOT = Path(__file__).resolve().parent.parent
MASTER = ROOT.parent.parent if ROOT.parent.name == "piano-adventure" else ROOT.parent
SCORE_REL = "piano-adventure/scores/to-sort-2026-12-05/liszt-transcendental-etude-no-5-feux-follets.mxl"
SCORE = MASTER / SCORE_REL
OUT = ROOT / "web/data/feux-levels.json"

HANDS = {"r": "1", "l": "2"}
# what each hand may play: the game's hand ranges (config.js hands: right G3 and up, left G4 and down), on a 61-key
# keyboard (C2 to C7). A level may ask for less (top, bottom)
RANGE = {"r": (55, 96), "l": (36, 67)}
NAME = {0: "", 1: "♯", -1: "♭", 2: "𝄪", -2: "𝄫"}
ACC = {**ACCIDENTAL, 2: "double-sharp", -2: "flat-flat"}
LETTERS = ["C", "D", "E", "F", "G", "A", "B"]


# ------------------------------------------------------------------ the notation --
def spelled(n):
    """A note as the game's text writes it: a sharp or a flat at most (a double sharp is the key above, as it sounds)."""
    if n["alter"] in (-1, 0, 1):
        return f'{n["step"]}{"" if not n["alter"] else "#" if n["alter"] > 0 else "b"}{n["octave"]}'
    m = n["midi"]
    names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
    return f"{names[m % 12]}{m // 12 - 1}"


def token(e):
    dur = TOKEN.get(e["lead"]["type"], "s") if not e["grace"] else "t"
    dot = "." if e["lead"]["dots"] and not e["grace"] else ""
    return "+".join(spelled(n) for n in e["notes"]) + dur + dot


def clef_xml(c):
    return f"<clef><sign>{c[0]}</sign><line>{c[1]}</line></clef>"


def xml_of(phrase):
    """The phrase as the score writes it: its own bars, beams, clefs, slurs and octave signs, in two-four."""
    beams = beams_for(phrase)
    slur_ids, inside = {}, set()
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
            parts.append(f'<attributes><divisions>{first["divisions"]}</divisions><key><fifths>{first["fifths"]}</fifths></key><time print-object="no"><beats>2</beats><beat-type>4</beat-type></time>{clef_xml(clef)}</attributes>')
        elif bar[0][0]["fifths"] != bars[bi - 1][0][0]["fifths"]:
            parts.append(f'<attributes><key><fifths>{bar[0][0]["fifths"]}</fifths></key></attributes>')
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
                    acc = f'<accidental>{ACC[n["alter"]]}</accidental>'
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
                    nots = [f'<slur type="{typ}" number="{num}"/>' for typ, num in e["lead"]["slurs"] if (id(e), num) in inside]
                    nots += [f'<tuplet type="{typ}"/>' for typ, br in e["lead"]["tuplet"]]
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


def name_of(phrase):
    bars = []
    for e in phrase:
        if e["m"] not in bars:
            bars.append(e["m"])
    letters = " ".join("+".join(n["step"] + NAME[n["alter"]] for n in e["notes"]) for e in phrase)
    where = f"Bar {bars[0]}" if len(bars) == 1 else f"Bars {bars[0]} to {bars[-1]}"
    return f"{where}: {letters}"


# ----------------------------------------------------------------------- reading --
class Score:
    def __init__(self, path):
        self.path = path
        self.measures = measures_of(read_score(path))
        self.order = play_order(self.measures)
        self.events = {h: events_of(self.measures, self.order, h) for h in HANDS}
        self.units = {h: units_of(self.events[h], h) for h in HANDS}
        self.cuts = {}

    def index_of(self, number):
        for k, (mi, p) in enumerate(self.order):
            if self.measures[mi]["number"] == str(number):
                return k
        raise SystemExit(f"there is no bar {number}")

    def cut(self, hand, lo, hi):
        """Every phrase of the hand, lo to hi events long (rules 1 to 4)."""
        if (hand, lo, hi) not in self.cuts:
            out = []
            for u in self.units[hand]:
                out.extend(split(u, lo, hi))
            self.cuts[(hand, lo, hi)] = out
        return self.cuts[(hand, lo, hi)]


def fits(p, hand, rule):
    """Whether a phrase may be played in this level: its hand's keys, its length, and its kind of notes."""
    lo, hi = RANGE[hand]
    lo, hi = max(lo, rule.get("bottom", 0)), min(hi, rule.get("top", 127))
    if len(p) < rule.get("least", 3):
        return False                                   # a pair is a breath between phrases, not one to play alone
    if any(m < lo or m > hi for e in p for m in e["midi"]):
        return False
    sizes = [len(e["midi"]) for e in p]
    kind = rule.get("kind", "single")
    if kind == "single":
        return max(sizes) == 1
    if kind == "double":
        return max(sizes) <= 2 and sizes.count(2) * 2 >= len(sizes)      # mostly two keys at once, none more
    if kind == "some":
        return max(sizes) <= 2                         # single notes with a double one here and there
    return max(sizes) <= rule.get("most", 4)           # "chords": up to so many keys at once


def candidates(S, hand, bars, lo, hi, rule):
    """What the bars give (bars: (first, last), or a list of such), in the order of the score, each phrase once."""
    spans = [(S.index_of(a), S.index_of(b)) for a, b in (bars if isinstance(bars[0], (list, tuple)) else [bars])]
    seen, out = set(), []
    for p in S.cut(hand, lo, hi):
        if not any(ka <= p[0]["k"] and p[-1]["k"] <= kb for ka, kb in spans) or not fits(p, hand, rule):
            continue
        sig = signature(p)
        if sig in seen:
            continue
        seen.add(sig)
        out.append(p)
    return out


def spread(ps, n):
    """n of them, evenly from the first to the last."""
    if len(ps) < n:
        return None
    if n == 1:
        return [ps[0]]
    return [ps[round(i * (len(ps) - 1) / (n - 1))] for i in range(n)]


def phrase_json(p, hand):
    return {
        "text": " ".join(token(e) for e in p), "hand": hand, "name": name_of(p), "xml": xml_of(p),
        "src": [{"m": e["m"], "at": e["onset"], "midi": e["midi"], "grace": e["grace"]} for e in p],
    }


def pid_of(p, hand):
    return f'{hand}{p[0]["m"]}-{p[0]["onset"]}'


# -------------------------------------------------------------------- the levels --
from feux_levels import LEVELS, BOSSES, SECTION_NAMES  # noqa: E402  (the plan: what each level plays, and who carries it)

# a note's share of a fireball's mana: a creature costs about what one of Vienna's does (three or four notes), however
# long its phrase; a double note is two notes. And a level is played whole: a creature falls on its phrase's last note.
# The first two are not (whole: False), as Für Elise's first three are not: a fireball does what it does, and a mouse
# falls to one; there no creature may outlive one pass of its phrase (fits), even a golden one, for the weakest wizard
EVEN = 3.5
KINDS = {"mouse": 5, "bluerat": 5, "hedgehog": 10, "bat": 10, "soldier": 10, "wisp": 10, "scarecrow": 15, "crow": 15,
         "frog": 20, "jack": 20, "horse": 20, "skeleton": 25, "operaghost": 25, "bigmummy": 35}


def outlives(kind, notes, level):
    return KINDS[kind] * 1.5 * (1 + 0.04 * (level - 1)) > 4.5 * (notes + 1)


def level_of(S, spec):
    phrases, waves, used = {}, [], []
    for take in spec["take"]:
        hand, bars, (lo, hi) = take["hand"], take["bars"], take["len"]
        rule = {k: v for k, v in take.items() if k not in ("hand", "bars", "len", "waves")}
        ps = candidates(S, hand, bars, lo, hi, rule)
        chosen = spread(ps, len(take["waves"]))
        if chosen is None:
            raise SystemExit(f'level {spec["n"]}: bars {bars} ({hand}, {lo} to {hi}, {rule}) give {len(ps)} phrases, the plan has {len(take["waves"])} waves')
        for gi, (p, (title, kinds)) in enumerate(zip(chosen, take["waves"])):
            pid = pid_of(p, hand)
            phrases[pid] = phrase_json(p, hand)
            notes = sum(len(e["midi"]) for e in p)
            used.append((pid, notes, len(kinds)))
            foes = []
            for j, kind in enumerate(kinds):
                foe = {"kind": kind, "at": [820, 1060, 1300][j] + (gi % 3) * 40, "notes": [pid]}
                if j == 1 and gi % 2 == 1:
                    foe["up"] = 1
                foes.append(foe)
            wave = {"name": title, "foes": foes}
            if len(spec["take"]) > 1:
                wave["hand"] = hand
            waves.append(wave)
    level = {
        "n": spec["n"], "name": spec["name"], "setting": spec["setting"], "hand": spec["take"][0]["hand"], "section": spec["section"],
        "idea": spec["idea"], "letters": spec.get("letters", False), "pace": spec["pace"],
        "names": [phrases[pid]["name"].split(": ")[1] for pid, _, _ in used[:4]],
        "phrases": phrases, "waves": waves,
    }
    if spec.get("whole", True):
        per = [notes for _, notes, k in used for _ in range(k)]
        level["mana"] = min(1, round(EVEN * len(per) / sum(per), 2))
        level["whole"] = True
    else:
        for pid, notes, _ in used:
            for w in waves:
                for f in w["foes"]:
                    if f["notes"] == [pid] and outlives(f["kind"], notes, spec["n"]):
                        raise SystemExit(f'level {spec["n"]} {w["name"]}: a {f["kind"]} would outlive one pass of {notes} notes')
    if "recruit" in spec:
        level["recruit"] = spec["recruit"]
    return level


def passage(S, hand, first, bars, most, rule):
    """Whole bars of one hand, from the barline: never across a rest, every note the score's."""
    ka = S.index_of(first)
    p = [e for e in S.events[hand] if ka <= e["k"] <= ka + bars - 1]
    nums = [S.measures[S.order[ka + i][0]]["number"] for i in range(bars)]
    if not p or p[0]["k"] != ka or p[-1]["k"] != ka + bars - 1:
        raise SystemExit(f"{hand} bar {first}: does not fill its {bars} bars ({nums})")
    if any(e["gap"] > 0 for e in p[:-1]):
        raise SystemExit(f"{hand} bar {first}: there is a rest inside")
    if not fits(p, hand, {**rule, "least": 1}):
        raise SystemExit(f"{hand} bar {first}: out of the hand's reach in the game, or not the notes the boss plays ({rule})")
    if sum(len(e["midi"]) for e in p) > most:
        raise SystemExit(f"{hand} bar {first}: more than {most} notes")
    if any(e["k"] != f["k"] and e["lead"]["beams"].get("1") in ("begin", "continue") for e, f in zip(p, p[1:])):
        raise SystemExit(f"{hand} bar {first}: a beam runs over a barline inside it")
    return p


def boss_level(S, spec):
    phrases, ids = {}, {"r": [], "l": []}
    for hand, first in spec["passages"]:
        p = passage(S, hand, first, spec["bars"], spec["most"], spec.get(hand, {"kind": "chords"}))
        pid = f'{hand}{p[0]["m"]}-bars'
        phrases[pid] = phrase_json(p, hand)
        ids[hand].append(pid)
    level = {
        "n": spec["n"], "name": spec["name"], "setting": spec["setting"], "hand": "r", "section": spec["section"],
        "idea": spec["idea"], "letters": False, "pace": 1, "mana": spec["mana"],
        "names": [f'{"Right" if h == "r" else "Left"} hand: bars {", ".join(pid[1:].split("-")[0] for pid in ids[h])}' for h in "rl" if ids[h]],
        "phrases": phrases,
        # the wave names the right hand's passages; the boss takes the left hand's when it turns (bosses/wisp.js)
        "waves": [{"name": spec["title"], "foes": [{"kind": spec["kind"], "at": 900, "notes": ids["r"], "plain": True}]}],
        "recruit": spec.get("recruit", False),
    }
    if "strength" in spec:
        level["strength"] = spec["strength"]
    return level


def build(args):
    S = Score(args.score)
    if args.try_:
        hand, a, b, lo, hi = args.try_[0], int(args.try_[1]), int(args.try_[2]), int(args.try_[3]), int(args.try_[4])
        rule = {"kind": args.try_[5] if len(args.try_) > 5 else "single"}
        if len(args.try_) > 6:
            rule["top"] = int(args.try_[6])
        for p in candidates(S, hand, (a, b), lo, hi, rule):
            print(f'  {pid_of(p, hand):10} {len(p):3} {" ".join(token(e) for e in p)}')
        return None
    levels = [level_of(S, spec) for spec in LEVELS] + [boss_level(S, b) for b in BOSSES]
    levels.sort(key=lambda L: L["n"])
    digest = hashlib.sha256(Path(args.score).read_bytes()).hexdigest()
    return {
        "v": 1,
        "about": "Feux follets (Liszt, Transcendental Etude No. 5) for Vienna After Dark, Claude's cut. Written by tools/feux_phrases.py from Lionel's MusicXML; do not edit by hand, run the tool. Every note is the score's: src says where (bar, onset in divisions).",
        "piece": "Feux follets",
        "score": {"file": SCORE_REL, "sha256": digest},
        "sections": SECTION_NAMES,
        "levels": levels,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--score", default=str(SCORE))
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--try", dest="try_", nargs="+", help="hand, first bar, last bar, shortest, longest[, single|some|double|chords[, top]]")
    args = ap.parse_args()
    data = build(args)
    if data is None:
        return
    Path(args.out).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    for L in data["levels"]:
        n = sum(len(w["foes"]) for w in L["waves"])
        lens = sorted(len(p["src"]) for p in L["phrases"].values())
        print(f'level {L["n"]:2} {L["name"]:24} {L["hand"]} {len(L["phrases"]):2} phrases {lens[0]:2} to {lens[-1]:2} long, {len(L["waves"]):2} waves, {n:2} creatures')


if __name__ == "__main__":
    main()
