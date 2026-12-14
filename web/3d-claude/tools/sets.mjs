// Which phrases each set of music deals, by how long they are: t1 for the small creatures, t2 for the middling ones,
// t3 for the heavy ones, boss for the last score. "15:EEF" is phrase EEF of level 15 in the set's levels file.
// l: the left hand has phrases of its own; without it the right hand's are played an octave lower, in the bass clef.
export const SETS = [
  { id: "first", file: "levels", letters: true, r: {
    t1: "1:C 1:D 1:E", t2: "1:CD 1:ED 1:DE 2:hcb-DC 2:hcb-CE",
    t3: "2:hcb-EDC 3:fj-CDE 3:fj-DEC 2:hcb-CED 2:hcb-DCE", boss: "2:hcb-EDC 3:fj-CDEC 3:fj-CDE 3:fj-DECC" } },
  { id: "songs", file: "levels", letters: true, r: {
    t1: "7:AAG 15:EEF 15:GFE 11:CDE 20:CEG", t2: "7:CCGG 15:EEFG 15:GFED 3:fj-CDEC 11:GFED 20:GGGA 18:CCEE",
    t3: "7:GGAAG 11:EGCDE 20:CDFED 18:CCEEGG 11:GABCD", boss: "15:EEFGGFED 18:CCEEGG 7:CDEFGFEDC 11:EGCDE" } },
  { id: "masters", file: "levels", r: {
    t1: "75:k3 75:ent3 60:prelude3 75:k4 57:moon3", t2: "76:tur5 67:ara5 67:ara-up 75:clem4 96:moon4 83:path4 57:moon",
    t3: "75:k545 75:clem-run 72:han8 75:ent 83:kb 96:moon8", boss: "76:tur 83:path 67:ara10 75:clem" },
    l: { t1: "82:iiVI 74:clem-run 69:sc4 74:bach2", t2: "69:kuh4 69:alb4 82:arp4 74:bach4 74:clem5 74:han4",
      t3: "69:kuh8 69:alb8 82:arp-up 74:han8 69:sc-hi", boss: "74:clem9 82:tur 69:kuh8 69:sc-run 74:han8" } },
  { id: "elise", file: "elise-levels", r: {
    t1: "1:r1-18 1:r2-18 1:r3-18 1:r7-18 12:r46-18", t2: "1:r0-0 1:r4-18 4:r27-0 12:r40-6 12:r37-18",
    t3: "3:r9b-18 3:r11-18 8:r32-6 8:r33-24 4:r28-0 8:r30-0", boss: "3:r0-0 3:r4-18 8:r36-0 15:r34-6 6:r66-0" },
    l: { t1: "2:l2-0 2:l3-0 2:l10-0 2:l11-0 2:l13-0", t2: "5:l30-0 5:l31-18 5:l25-0 5:l26-0",
      t3: "2:l24b-0 5:l27-0 13:l30-0 13:l31-6", boss: "5:l27-0 18:l28-0 13:l30-0 2:l24b-0" } },
  { id: "feux", file: "feux-levels", r: {
    t1: "1:r1-12 1:r2-12 1:r5-21 1:r6-3 4:r114-9", t2: "3:r1-12 3:r2-0 3:r2-15 9:r113-12 4:r114-33 7:r43-18 3:r6-3",
    t3: "11:r18-12 11:r19-0 11:r19-36 11:r22-24 9:r59-30 15:r1-12", boss: "13:r1-12 22:r30-12 18:r19-15 13:r5-21 13:r2-0" },
    l: { t1: "2:l30-12 2:l30-24 2:l31-0 2:l31-12", t2: "8:l109-18 8:l110-0 8:l110-12 8:l110-30 5:l53-12",
      t3: "17:l53-27 17:l110-24 21:l110-0 21:l32-24", boss: "20:l30-bars 20:l32-bars 12:l97-0 17:l118-21" } },
];
