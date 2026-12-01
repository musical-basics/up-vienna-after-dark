import { partsOf, extractPart, DRUMS } from "./instruments.js";
// MusicXML 4.0 writer and reader for the score model. The writer is the
// contract with piano-fingering's pipeline: build_song.py reads measure
// numbers, divisions, <backup>, <staff>, <voice>, ties, graces, fingerings
// and ornaments; build_expert.py reads dynamics, wedges, pedal, words and
// articulations; Verovio engraves the rest. Divisions are the MINIMUM that
// expresses every duration (like MuseScore), because song.json's `xo` and
// the notehead join key are measured in them.

import { attrsAt, measureLength, minDivisions, staffOfVoice, eventQuarters, voiceOnsets, splitValue,
         normalize, newId, TYPES, measureQuarters } from "./model.js";
import { keyAccidentals } from "./spell.js";
import { inDivs, add, sub, cmp, ZERO, F } from "./frac.js";
import { parseXml, child, children, textOf, find, escape } from "./xml.js";

import { studioDirections, studioNotations, studioLyrics, readStudioNote, readStudioDirection, readHarmony, readFigures } from "./studio-xml.js";

const ACC_NAME = { "-2": "flat-flat", "-1": "flat", 0: "natural", 1: "sharp", 2: "double-sharp" };
const ACC_ALT = { "flat-flat": -2, flat: -1, natural: 0, sharp: 1, "double-sharp": 2, "sharp-sharp": 2 };
const UNIT_QUARTERS = { whole: 4, half: 2, quarter: 1, eighth: 0.5, "16th": 0.25 };
const DYN_SOUND = { ppp: 26, pp: 36, p: 49, mp: 64, mf: 80, f: 96, ff: 112, fff: 126, sfz: 110, sf: 110, fp: 100, rfz: 110 };
const ARTIC_TAG = { staccato: "staccato", staccatissimo: "staccatissimo", tenuto: "tenuto", accent: "accent", marcato: "strong-accent" };
const TAG_ARTIC = Object.fromEntries(Object.entries(ARTIC_TAG).map(([a, b]) => [b, a]));

function barStyle(marks, side) {
  if (!marks) return null;
  if (side === "left") return marks.repeat === "start" || marks.repeat === "both" ? "heavy-light" : null;
  if (marks.repeat === "end" || marks.repeat === "both") return "light-heavy";
  if (marks.barline === "final") return "light-heavy";
  if (marks.barline === "double") return "light-light";
  if (["dashed","dotted","heavy","tick","short"].includes(marks.barline)) return marks.barline;
  return null;
}

// `divisions` is a floor: the writer never goes below what the durations
// need, but a caller may ask for more (the pipeline's golden Twinkle was
// written at 2).
export function toMusicXML(score, { software = "The Composer's Desk", divisions = 1 } = {}) {
  normalize(score);
  if (score.parts?.length) {
    const documents=score.parts.map(part=>toMusicXML(extractPart(score,part.id),{software,divisions}));
    const list='<part-list>'+score.parts.map((p,i)=>`<score-part id="P${i+1}"><part-name>${escape(p.name)}</part-name>${p.percussion?DRUMS.map(([name,pitch])=>`<score-instrument id="D${i+1}_${pitch}"><instrument-name>${escape(name)}</instrument-name></score-instrument>`).join(''):''}<score-instrument id="I${i+1}"><instrument-name>${escape(p.name)}</instrument-name></score-instrument><midi-instrument id="I${i+1}"><midi-channel>${i%15+1}</midi-channel><midi-program>${(p.program||0)+1}</midi-program></midi-instrument>${p.percussion?DRUMS.map(([name,pitch])=>`<midi-instrument id="D${i+1}_${pitch}"><midi-channel>10</midi-channel><midi-unpitched>${pitch+1}</midi-unpitched></midi-instrument>`).join(''):''}</score-part>`).join('')+'</part-list>';
    const head=documents[0].split('<part-list>')[0];
    return head+list+documents.map((xml,i)=>xml.match(/<part id="P1">[\s\S]*?<\/part>/)[0].replace('<part id="P1">',`<part id="P${i+1}">`).replace(/id="D(\d+)"/g,`id="D${i+1}_$1"`)).join('')+'</score-partwise>';
  }
  const div = Math.max(minDivisions(score), divisions);
  const L = [];
  const push = (s) => L.push(s);
  push('<?xml version="1.0" encoding="UTF-8"?>');
  push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
  push('<score-partwise version="4.0">');
  push(`<work><work-title>${escape(score.meta.title || "")}</work-title></work>`);
  if (score.meta.subtitle) push(`<movement-title>${escape(score.meta.subtitle)}</movement-title>`);
  push(`<identification>${score.meta.composer ? `<creator type="composer">${escape(score.meta.composer)}</creator>` : ""}${score.meta.lyricist?`<creator type="lyricist">${escape(score.meta.lyricist)}</creator>`:''}${score.meta.copyright?`<rights>${escape(score.meta.copyright)}</rights>`:''}<encoding><software>${escape(software)}</software></encoding>${score.layers.style?`<miscellaneous><miscellaneous-field name="ultimate-pianist-style">${escape(JSON.stringify(score.layers.style))}</miscellaneous-field></miscellaneous>`:''}</identification>`);
  push(`<part-list><score-part id="P1"><part-name>${escape(score.meta.partName || 'Piano')}</part-name>${score.percussion?DRUMS.map(([name,pitch])=>`<score-instrument id="D${pitch}"><instrument-name>${escape(name)}</instrument-name></score-instrument>`).join('')+DRUMS.map(([name,pitch])=>`<midi-instrument id="D${pitch}"><midi-channel>10</midi-channel><midi-unpitched>${pitch+1}</midi-unpitched></midi-instrument>`).join(''):''}</score-part></part-list>`);
  push('<part id="P1">');

  let prev = null;
  // Verovio draws NOTHING for a pedal line whose start never meets a stop
  // (measured 6.2.1: the <g class="pedal"> comes back empty), and the desk's
  // P key marks one event at a time — so a pedal left open at the score's
  // end is closed at the final barline. Audibly identical (the damper was
  // held to the end either way); now the line is drawn to the end too.
  // "Last" is by MUSICAL time (measure, onset), never document order: with
  // <backup> a voice-1 stop on beat 3 is written before a voice-5 start on
  // beat 1 of the same bar.
  let lastPedal = null;
  score.measures.forEach((m, mi) => {
    for (const voice of Object.values(m.voices)) {
      const ons = voiceOnsets(voice);
      voice.forEach((ev, i) => {
        if (!ev.pedal) return;
        const later = !lastPedal || mi > lastPedal.mi
          || (mi === lastPedal.mi && (cmp(ons[i], lastPedal.q) > 0 || (cmp(ons[i], lastPedal.q) === 0 && ev.pedal !== "stop")));
        if (later) lastPedal = { mi, q: ons[i], kind: ev.pedal };
      });
    }
  });
  const pedalOpen = !!lastPedal && lastPedal.kind !== "stop";
  score.measures.forEach((m, mi) => {
    const a = attrsAt(score, mi);
    const len = measureLength(score, mi);
    const lenDivs = inDivs(len, div);
    const marks = m.marks || {};
    const endingStart = marks.ending && !(mi > 0 && sameEnding(score.measures[mi - 1].marks, marks));
    const endingStop = marks.ending && !(mi + 1 < score.measures.length && sameEnding(score.measures[mi + 1].marks, marks));
    push(`<measure number="${escape(m.n)}"${m.actual ? ' implicit="yes"' : ""}>`);
    if (marks.break) push(`<print ${marks.break === "page" ? "new-page" : "new-system"}="yes"/>`);
    // left barline
    const leftStyle = barStyle(marks, "left");
    if (leftStyle || endingStart) {
      push('<barline location="left">');
      if (leftStyle) push(`<bar-style>${leftStyle}</bar-style>`);
      if (endingStart) push(`<ending number="${marks.ending.join(",")}" type="start"/>`);
      if (leftStyle) push('<repeat direction="forward"/>');
      push("</barline>");
    }
    // attributes: everything on the first measure, changes afterwards
    if (mi === 0 || m.attrs) {
      const parts = [];
      if (mi === 0) parts.push(`<divisions>${div}</divisions>`);
      if (mi === 0 || m.attrs.key !== undefined) parts.push(`<key><fifths>${a.key}</fifths></key>`);
      if (mi === 0 || m.attrs.time) parts.push(`<time><beats>${a.time[0]}</beats><beat-type>${a.time[1]}</beat-type></time>`);
      if (mi === 0) parts.push(`<staves>${score.staffCount||2}</staves>`);
      if (mi === 0 || m.attrs.clefs) {
        for (let staff=1;staff<=(score.staffCount||2);staff++) {const clef=a.clefs[staff-1]||'G';parts.push(`<clef number="${staff}"><sign>${clef==='C4'?'C':clef}</sign><line>${clef==='F'||clef==='C4'?4:clef==='C'?3:2}</line></clef>`);}
      }
      push(`<attributes>${parts.join("")}</attributes>`);
    }
    if (m.tempo) {
      const t = m.tempo;
      const unit = (t.beat || "quarter").replace("dotted-", "");
      const dotted = (t.beat || "").startsWith("dotted-");
      const qbpm = t.bpm * (UNIT_QUARTERS[unit] || 1) * (dotted ? 1.5 : 1);
      const words = t.text ? `<direction-type><words font-weight="bold">${escape(t.text)}</words></direction-type>` : "";
      push(`<direction placement="above">${words}<direction-type><metronome><beat-unit>${unit}</beat-unit>${dotted ? "<beat-unit-dot/>" : ""}<per-minute>${t.bpm}</per-minute></metronome></direction-type><sound tempo="${qbpm}"/></direction>`);
    }
    if (marks.rehearsal) push(`<direction placement="above"><direction-type><rehearsal>${escape(marks.rehearsal)}</rehearsal></direction-type></direction>`);

    if(marks.marker) push(`<direction placement="above"><direction-type>${['Segno','Coda'].includes(marks.marker)?`<${marks.marker.toLowerCase()}/>`:`<words>${escape(marks.marker)}</words>`}</direction-type><sound ${marks.marker==='Fine'?'fine="yes"':marks.marker.toLowerCase()+'="1"'}/></direction>`);
    if(marks.jump) push(`<direction placement="above"><direction-type><words>${escape(marks.jump)}</words></direction-type><sound ${marks.jump==='To Coda'?'tocoda="1"':marks.jump.startsWith('D.S.')?'dalsegno="1"':'dacapo="yes"'}/></direction>`);
    // voices in numeric order, <backup> between them
    const voices = Object.keys(m.voices).sort((x, y) => x - y).filter((v) => m.voices[v].length);
    const keyAcc = keyAccidentals(a.key);
    const accState = {}; // "C4" -> alt in force this measure (per staff is overkill: accidentals carry across staves in the reader's eye)
    voices.forEach((v, vi) => {
      const voice = m.voices[v];
      const staff = staffOfVoice(v);
      const onsets = voiceOnsets(voice);
      const beams = beamPlan(voice, onsets, a.time);
      let cursor = ZERO;
      voice.forEach((ev, ei) => {
        // directions attached to the event come first, on its staff
        const evStaff = (ev.notes && ev.notes[0] && ev.notes[0].staff) || staff;
        if (ev.dyn) push(`<direction placement="below"><direction-type><dynamics><${ev.dyn}/></dynamics></direction-type><staff>${evStaff}</staff><sound dynamics="${DYN_SOUND[ev.dyn] || 80}"/></direction>`);
        if (ev.hairpin) push(`<direction placement="below"><direction-type><wedge type="${ev.hairpin === "cresc" ? "crescendo" : ev.hairpin === "dim" ? "diminuendo" : "stop"}"/></direction-type><staff>${evStaff}</staff></direction>`);
        for (const w of ev.text || []) push(`<direction placement="below"><direction-type><words>${escape(w)}</words></direction-type><staff>${evStaff}</staff></direction>`);
        if (ev.pedal) push(`<direction placement="below"><direction-type><pedal type="${ev.pedal}" line="yes"/></direction-type><staff>${evStaff}</staff></direction>`);

        push(studioDirections(ev, evStaff));
        const q = eventQuarters(ev);
        const durDivs = ev.grace ? 0 : ev.dur[0] === "measure" ? lenDivs : inDivs(q, div);
        const tupletStart = ev.tuplet && !(ei > 0 && sameTuplet(voice[ei - 1], ev));
        const tupletStop = ev.tuplet && !(ei + 1 < voice.length && sameTuplet(voice[ei + 1], ev));
        const notes = ev.rest ? [null] : ev.notes;
        notes.forEach((n, ni) => {
          const parts = [];
          // the event id rides on the <note> (chord members get a suffix):
          // Verovio carries it onto the SVG group, which is how the editor
          // finds an event's noteheads (build_sheet.py re-stamps its own)
          const nid = ni === 0 ? ev.id : `${ev.id}_${ni}`;
          if (ev.grace) parts.push(ev.slash === false ? "<grace/>" : '<grace slash="yes"/>');
          if (ni > 0) parts.push("<chord/>");
          if (!n) parts.push(ev.dur[0] === "measure" ? '<rest measure="yes"/>' : "<rest/>");
          else if(n.unpitched!=null)parts.push(`<unpitched><display-step>${n.step}</display-step><display-octave>${n.oct}</display-octave></unpitched>`);
          else parts.push(`<pitch><step>${n.step}</step>${n.alt ? `<alter>${n.alt}</alter>` : ""}<octave>${n.oct}</octave></pitch>`);
          if (!ev.grace) parts.push(`<duration>${durDivs}</duration>`);
          if (n && (n.tie === "stop" || n.tie === "both")) parts.push('<tie type="stop"/>');
          if (n && (n.tie === "start" || n.tie === "both")) parts.push('<tie type="start"/>');
          if(n?.unpitched!=null)parts.push(`<instrument id="D${n.unpitched}"/>`);
          parts.push(`<voice>${v}</voice>`);
          if (ev.dur[0] !== "measure") parts.push(`<type>${ev.dur[0]}</type>`);
          for (let d = 0; d < (ev.dur[1] || 0); d++) parts.push("<dot/>");
          if (n && n.tie !== "stop") {
            const k = n.step + n.oct;
            const inForce = k in accState ? accState[k] : keyAcc[n.step];
            if ((n.alt || 0) !== inForce) {
              parts.push(`<accidental>${ACC_NAME[n.alt || 0]}</accidental>`);
              accState[k] = n.alt || 0;
            }
          }
          if (ev.tuplet) parts.push(`<time-modification><actual-notes>${ev.tuplet[0]}</actual-notes><normal-notes>${ev.tuplet[1]}</normal-notes></time-modification>`);
          // a flipped stem, on every note of the chord so the beam follows it
          if (n && ev.stem) parts.push(`<stem>${ev.stem}</stem>`);
          if (ev.notehead && n) parts.push(`<notehead>${escape(ev.notehead)}</notehead>`);
          parts.push(`<staff>${(n && n.staff) || staff}</staff>`);
          const manualBeams = ev.beams || (ev.beam === "break" ? [] : beams[ei]);
          if (ni === 0 && manualBeams) manualBeams.forEach((st, bi) => parts.push(`<beam number="${bi + 1}">${st}</beam>`));
          const nts = [];
          if (n && (n.tie === "stop" || n.tie === "both")) nts.push('<tied type="stop"/>');
          if (n && (n.tie === "start" || n.tie === "both")) nts.push('<tied type="start"/>');
          if (ni === 0 && ev.slur === "stop") nts.push('<slur type="stop" number="1"/>');
          if (ni === 0 && ev.slur === "start") nts.push('<slur type="start" number="1"/>');
          if (ni === 0 && tupletStart) nts.push('<tuplet type="start" bracket="yes"/>');
          if (ni === 0 && tupletStop) nts.push('<tuplet type="stop"/>');
          if (ni === 0 && ev.artic && ev.artic.length) nts.push(`<articulations>${ev.artic.map((x) => `<${ARTIC_TAG[x] || x}/>`).join("")}</articulations>`);
          if (n && (n.fing || n.sub || n.altFing)) {
            const f = [];
            if (n.fing) f.push(`<fingering>${n.fing}</fingering>`);
            if (n.sub) f.push(`<fingering substitution="yes">${n.sub}</fingering>`);
            if (n.altFing) f.push(`<fingering alternate="yes">${n.altFing}</fingering>`);
            nts.push(`<technical>${f.join("")}</technical>`);
          }
          if (ni === 0 && ev.trill) nts.push("<ornaments><trill-mark/></ornaments>");
          nts.push(studioNotations(ev, ni));
          if (nts.some(Boolean)) parts.push(`<notations>${nts.join("")}</notations>`);
          if (ni === 0) parts.push(studioLyrics(ev));
          const properties = (ev.visible === false ? ' print-object="no"' : '') + (ev.color ? ` color="${escape(ev.color.toUpperCase())}"` : '') + (ev.offset ? ` relative-x="${Number(ev.offset.x)||0}" relative-y="${Number(ev.offset.y)||0}"` : '');
          push(`<note id="${nid}"${properties}>${parts.join("")}</note>`);
        });
        cursor = add(cursor, ev.dur[0] === "measure" ? len : q);
      });
      if (vi < voices.length - 1) push(`<backup><duration>${inDivs(cursor, div)}</duration></backup>`);
    });
    if (mi === score.measures.length - 1 && pedalOpen) push('<direction placement="below"><direction-type><pedal type="stop" line="yes"/></direction-type><staff>2</staff></direction>');
    // right barline
    const rightStyle = barStyle(marks, "right");
    if (rightStyle || endingStop) {
      const repeatEnd = marks.repeat === "end" || marks.repeat === "both";
      push('<barline location="right">');
      if (rightStyle) push(`<bar-style>${rightStyle}</bar-style>`);
      if (endingStop) push(`<ending number="${marks.ending.join(",")}" type="${repeatEnd ? "stop" : "discontinue"}"/>`);
      if (repeatEnd) push(`<repeat direction="backward"${marks.times && marks.times !== 2 ? ` times="${marks.times}"` : ""}/>`);
      push("</barline>");
    }
    push("</measure>");
    prev = a;
  });
  push("</part></score-partwise>");
  return L.join("\n") + "\n";
}

// ------------------------------------------------------------------ beams
// Beaming by the meter's conventions (the reader ignores beams; they are
// recomputed here on every write). Level 1 = eighths, 2 = 16ths, 3 = 32nds…
// The PRIMARY group is a half bar in 4/4, 2/4 and 2/2, a beat in 3/4 and the
// odd meters, a dotted quarter in compound meters; secondary beams break at
// every beat (simple) or dotted quarter (compound) inside it, so eight 16ths
// share one beam with the second beam broken in the middle. A rest, a note
// of a quarter or longer, or a tuplet boundary ends a run.
const BEAM_LEVEL = { eighth: 1, "16th": 2, "32nd": 3, "64th": 4, "128th": 5 };
function beamPlan(voice, onsets, time) {
  const [beats, beatType] = time;
  const compound = beatType === 8 && beats % 3 === 0 && beats >= 6;
  const primary = compound ? 1.5 : beats === 3 && beatType === 8 ? 1.5 : beatType === 2 ? 2 : (beats === 4 || beats === 2) && beatType === 4 ? 2 : 1;
  const subQ = (level) => (compound ? [null, primary, 1.5, 0.75, 0.375][Math.min(level, 4)] : [null, primary, 1, 0.5, 0.25][Math.min(level, 4)]);
  const lvl = (ev) => (ev.rest || ev.grace ? 0 : BEAM_LEVEL[ev.dur[0]] || 0);
  const on = onsets.map((o) => o[0] / o[1]);
  // tuplet runs are their own groups
  const tup = [];
  let run = -1;
  voice.forEach((ev, i) => { if (ev.tuplet) { if (i === 0 || !sameTuplet(voice[i - 1], ev)) run++; tup[i] = run; } else tup[i] = null; });
  const gkey = (i, level) => {
    if (tup[i] != null) return "t" + tup[i] + (level >= 2 ? ":" + Math.floor(on[i] / subQ(level) + 1e-6) : "");
    return Math.floor(on[i] / subQ(level) + 1e-6);
  };
  const plan = voice.map(() => null);
  let i = 0;
  while (i < voice.length) {
    if (!lvl(voice[i])) { i++; continue; }
    let j = i;
    while (j + 1 < voice.length && lvl(voice[j + 1]) && gkey(j + 1, 1) === gkey(i, 1) && (tup[j + 1] === tup[i])) j++;
    if (j > i) {
      for (let k = i; k <= j; k++) {
        const L = lvl(voice[k]);
        const states = [];
        for (let n = 1; n <= L; n++) {
          const prev = k > i && lvl(voice[k - 1]) >= n && gkey(k - 1, n) === gkey(k, n);
          const next = k < j && lvl(voice[k + 1]) >= n && gkey(k + 1, n) === gkey(k, n);
          states.push(prev && next ? "continue" : prev ? "end" : next ? "begin" : (k < j ? "forward hook" : "backward hook"));
        }
        plan[k] = states;
      }
    }
    i = j + 1;
  }
  return plan;
}

const sameEnding = (a, b) => !!(a && a.ending && b && b.ending && a.ending.join() === b.ending.join());
const sameTuplet = (a, b) => !!(a.tuplet && b.tuplet && a.tuplet[0] === b.tuplet[0] && a.tuplet[1] === b.tuplet[1]);

// ------------------------------------------------------------------ reader

export function fromMusicXML(text) {
  const root = parseXml(text);
  if (root.tag !== "score-partwise") throw new Error(`expected score-partwise, got ${root.tag}`);
  const xmlParts=children(root,'part');
  if(xmlParts.length>1) {
    const emit=n=>`<${n.tag}${Object.entries(n.attrs).map(([k,v])=>` ${k}="${escape(v)}"`).join('')}>${escape(n.text)}${n.children.map(emit).join('')}</${n.tag}>`;
    const header=root.children.filter(n=>n.tag!=='part').map(emit).join('');
    const scores=xmlParts.map(p=>fromMusicXML('<score-partwise>'+header+emit(p)+'</score-partwise>'));
    const score=scores[0];score.parts=[];let offset=0;
    scores.forEach((part,i)=>{const count=part.staffCount||2;const desc=children(child(root,'part-list'),'score-part').find(p=>p.attrs.id===xmlParts[i].attrs.id);score.parts.push({id:'part-'+i,name:textOf(desc,'part-name')||'Instrument',clefs:attrsAt(part,0).clefs.slice(0,count),program:Number(textOf(find(desc,'midi-instrument'),'midi-program')||1)-1,...(children(desc,'midi-instrument').some(m=>Number(textOf(m,'midi-channel'))===10)?{percussion:true}:{})});
      if(i)part.measures.forEach((m,mi)=>{while(mi>=score.measures.length)score.measures.push({n:String(mi+1),voices:{}});const dest=score.measures[mi];for(const[v,events]of Object.entries(m.voices)){dest.voices[Number(v)+offset*4]=events;for(const e of events){e.id=newId(score);for(const n of e.notes||[])if(n.staff)n.staff+=offset;}}const clefs=attrsAt(part,mi).clefs;dest.attrs={...dest.attrs,clefs:[...attrsAt(score,mi).clefs.slice(0,offset),...clefs.slice(0,count)]};});
      offset+=count;
    });score.staffCount=offset;return normalize(score);
  }
  const drumMap=Object.fromEntries(children(child(root,'part-list'),'score-part').flatMap(p=>children(p,'midi-instrument').filter(i=>textOf(i,'midi-unpitched')).map(i=>[i.attrs.id,Number(textOf(i,'midi-unpitched'))-1])));
  const declared=Number(textOf(find(xmlParts[0],'measure/attributes'),'staves'))||1;
  const score = { v: 1, meta: {}, measures: [], layers: {}, nextId: 1, ...(declared!==2?{staffCount:declared}:{}) };
  score.meta.title = textOf(find(root, "work/work-title")) || textOf(child(root, "movement-title")) || "Untitled";
  score.meta.subtitle = child(root, "work") && textOf(child(root, "movement-title")) || "";
  score.meta.composer = (children(child(root, "identification"), "creator").find((c) => c.attrs.type === "composer") || { text: "" }).text.trim();
  const creators=children(child(root,'identification'),'creator');
  const lyricist=creators.find(c=>c.attrs.type==='lyricist');if(lyricist)score.meta.lyricist=lyricist.text.trim();
  const rights=textOf(child(root,'identification'),'rights');if(rights)score.meta.copyright=rights;
  const style=children(find(root,'identification/miscellaneous'),'miscellaneous-field').find(f=>f.attrs.name==='ultimate-pianist-style');
  if(style){try{score.layers.style=JSON.parse(style.text);}catch{}}
  const part = child(root, "part");
  const partName=textOf(children(child(root,"part-list"),"score-part").find(p=>p.attrs.id===part?.attrs.id),"part-name");
  if(partName && partName!=="Piano")score.meta.partName=partName;
  if(Object.keys(drumMap).length && declared===1)score.percussion=true;
  if (!part) throw new Error("no <part>");

  let div = 1;
  let firstAttrs = true;
  for (const mx of children(part, "measure")) {
    const m = { n: mx.attrs.number || String(score.measures.length + 1), voices: {} };
    const attrs = {};
    let cursor = ZERO;                // divisions -> quarters
    const voiceEnd = {};              // voice -> quarters covered so far
    const lastEv = {};                // voice -> last event (for <chord/>)
    let prevV = null;                 // the voice of the note before (a chord member's, when it names none)
    const pending = Object.fromEntries(Array.from({length:declared},(_,i)=>[i+1,[]])); // directions waiting for the next note on their staff
    const lastOnStaff = {};
    let pendingFigures=null;
    const qOf = (d) => F(d, div);

    for (const el of mx.children) {
      switch (el.tag) {
        case "attributes": {
          const dv = textOf(el, "divisions");
          if (dv) div = Number(dv);
          const key = find(el, "key/fifths");
          if (key) attrs.key = Number(key.text);
          const time = child(el, "time");
          if (time) attrs.time = [textOf(time, "beats").split("+").reduce((a,b)=>a+Number(b),0), Number(textOf(time, "beat-type"))];
          const clefs = children(el, "clef");
          if (clefs.length) {
            attrs.clefs = firstAttrs ? ["G", "F"] : undefined;
            const cur = attrs.clefs || [...attrsAt(score, score.measures.length - 1).clefs];
            for (const c of clefs) cur[(Number(c.attrs.number || 1)) - 1] = textOf(c, "sign") === "C" && textOf(c,"line") === "4" ? "C4" : textOf(c, "sign");
            attrs.clefs = cur;
          }
          break;
        }
        case "backup": cursor = sub(cursor, qOf(Number(textOf(el, "duration")))); break;
        case "forward": cursor = add(cursor, qOf(Number(textOf(el, "duration")))); break;
        case "print": if (el.attrs['new-page'] === 'yes' || el.attrs['new-system'] === 'yes') (m.marks ||= {}).break = el.attrs['new-page'] === 'yes' ? 'page' : 'system'; break;
        case "harmony": { const h = readHarmony(el); if (h) pending[Number(textOf(el,'staff')) || 1].push({harmony:h}); break; }
        case "figured-bass": pendingFigures=readFigures(el); break;
        case "direction": {
          const staff = Number(textOf(el, "staff") || 1);
          const d = {};
          for (const dt of children(el, "direction-type")) {
            readStudioDirection(dt, d);
            const dyn = child(dt, "dynamics");
            if (dyn && dyn.children[0]) d.dyn = dyn.children[0].tag;
            const w = child(dt, "wedge");
            if (w) d.hairpin = w.attrs.type === "crescendo" ? "cresc" : w.attrs.type === "diminuendo" ? "dim" : "stop";
            const p = child(dt, "pedal");
            if (p) d.pedal = p.attrs.type;
            const words = child(dt, "words");
            if (words && words.text.trim()) (d.text = d.text || []).push(words.text.trim());
            const met = child(dt, "metronome");
            if (met) d.tempo = { bpm: Number(textOf(met, "per-minute")), beat: (child(met, "beat-unit-dot") ? "dotted-" : "") + textOf(met, "beat-unit") };
            const reh = child(dt, "rehearsal");
            if (reh) d.rehearsal = reh.text.trim();
          }
          const snd = child(el, "sound");
          if(snd){const a=snd.attrs;if(a.segno||a.coda||a.fine){(m.marks||={}).marker=a.segno?'Segno':a.coda?'Coda':'Fine';delete d.text;}if(a.dacapo||a.dalsegno||a.tocoda){(m.marks||={}).jump=d.text?.join(' ')||(a.tocoda?'To Coda':a.dalsegno?'D.S.':'D.C.');delete d.text;}}
          if (snd && snd.attrs.tempo && !d.tempo) d.tempo = { bpm: Number(snd.attrs.tempo), beat: "quarter" };
          if (d.tempo) {
            if (!m.tempo) {
              m.tempo = d.tempo;
              if (d.text && d.text.length) { m.tempo.text = d.text.shift(); if (!d.text.length) delete d.text; }
            }
            delete d.tempo;
          }
          if (d.rehearsal) { (m.marks = m.marks || {}).rehearsal = d.rehearsal; delete d.rehearsal; }
          if (Object.keys(d).length) (pending[staff] ||= []).push(d);
          break;
        }
        case "barline": {
          const marks = (m.marks = m.marks || {});
          const rep = child(el, "repeat");
          const style = textOf(el, "bar-style");
          if (rep) {
            if (rep.attrs.direction === "forward") marks.repeat = marks.repeat === "end" ? "both" : "start";
            else {
              marks.repeat = marks.repeat === "start" ? "both" : "end";
              if (rep.attrs.times) marks.times = Number(rep.attrs.times);
            }
          } else if (style === "light-heavy") marks.barline = "final";
          else if (style === "light-light") marks.barline = "double";
          else if (["dashed","dotted","heavy","tick","short"].includes(style)) marks.barline=style;
          const end = child(el, "ending");
          if (end && end.attrs.type === "start") marks.ending = String(end.attrs.number || "1").split(/[\s,]+/).filter(Boolean).map(Number);
          break;
        }
        case "note": {
          const isChord = !!child(el, "chord");
          const staffEl = textOf(el, "staff");
          const staff = Number(staffEl || 1);
          // a <chord/> note with no <voice> of its own is a member of the note
          // before it (Arabesque's lesson source writes its LH triads that way;
          // defaulting them to voice 1 tore every chord in 55 of the game's
          // scores into a second, overfull voice)
          const rawV = textOf(el, "voice");
          let v;
          if (!rawV && isChord && prevV) v = prevV;   // already on its staff's voices
          else {
            v = rawV || "1";
            if (Number(v) <= 4 && staff > 1 && !hasVoiceStaffSplit(part)) v = String(Number(v) + 4*(staff-1));
          }
          prevV = v;
          const voice = (m.voices[v] = m.voices[v] || []);
          const grace = child(el, "grace");
          const durDivs = Number(textOf(el, "duration") || 0);
          const q = grace ? ZERO : qOf(durDivs);
          const restEl = child(el, "rest");
          const pitchEl = child(el, "pitch"),unpitchedEl=child(el,"unpitched");
          const note = unpitchedEl ? {step:textOf(unpitchedEl,"display-step")||"C",oct:Number(textOf(unpitchedEl,"display-octave")||5),alt:0,unpitched:drumMap[child(el,"instrument")?.attrs.id]??38} : pitchEl ? {
            step: textOf(pitchEl, "step"), alt: Number(textOf(pitchEl, "alter") || 0), oct: Number(textOf(pitchEl, "octave")),
          } : null;
          if (note) {
            const ties = children(el, "tie").map((t) => t.attrs.type);
            if (ties.includes("start") && ties.includes("stop")) note.tie = "both";
            else if (ties.includes("start")) note.tie = "start";
            else if (ties.includes("stop")) note.tie = "stop";
            const tech = find(el, "notations/technical");
            for (const f of children(tech, "fingering")) {
              const val = f.text.trim();
              if (!val) continue;
              if (f.attrs.substitution === "yes") note.sub = val;
              else if (f.attrs.alternate === "yes") note.altFing = val;
              else if (!note.fing) note.fing = val;
            }
            if (staffEl && staff !== staffOfVoice(v)) note.staff = staff;
          }
          if (isChord && lastEv[v] && note) {
            lastEv[v].notes.push(note);
            // a chord's arpeggio may sit on any of its notes (MuseScore marks each one)
            if (find(el, "notations/arpeggiate")) lastEv[v].arpeggio = true;
            break;
          }
          // a gap in this voice (a <forward>, or a voice entering late) is rest
          const startQ = voiceEnd[v] || ZERO;
          if (cmp(cursor, startQ) > 0) {
            for (const dur of splitValue(sub(cursor, startQ))) voice.push({ id: newId(score), dur, rest: true });
          }
          let dur;
          const type = textOf(el, "type");
          const dots = children(el, "dot").length;
          const tm = child(el, "time-modification");
          if (restEl && restEl.attrs.measure === "yes") dur = ["measure", 0];
          else if (restEl && type && !tm && TYPES[type] && cmp(eventQuarters({ dur: [type, dots] }), q) !== 0) {
            // a rest whose written value is not its length: a whole rest
            // filling a 2/4 bar (the Beethoven's 5th lesson), read as the bar
            // rest it is rather than a bar and a half of silence
            const meter = measureQuarters(attrs.time || attrsAt(score, score.measures.length - 1).time);
            dur = cmp(q, meter) === 0 ? ["measure", 0] : exactType(q) || [type, dots];
          }
          else if (type) dur = [type, dots];
          else dur = guessType(q);
          const ev = { id: newId(score), dur };
          if (grace) { ev.grace = true; if (grace.attrs.slash !== "yes") ev.slash = false; }
          if (tm) ev.tuplet = [Number(textOf(tm, "actual-notes")), Number(textOf(tm, "normal-notes"))];
          if (note) ev.notes = [note]; else ev.rest = true;
          const stemEl = textOf(el, "stem");
          if (note && (stemEl === "up" || stemEl === "down")) ev.stem = stemEl;
          const nots = child(el, "notations");
          if (nots) {
            const arts = child(nots, "articulations");
            if (arts) ev.artic = arts.children.map((c) => TAG_ARTIC[c.tag] || c.tag);
            const slur = child(nots, "slur");
            if (slur) ev.slur = slur.attrs.type;
            const orn = child(nots, "ornaments");
            if (orn && (child(orn, "trill-mark") || child(orn, "wavy-line"))) ev.trill = true;
          }
          if(pendingFigures){ev.figures=pendingFigures;pendingFigures=null;}
          readStudioNote(el, ev);
          const evStaff = (note && note.staff) || staffOfVoice(v);
          for (const d of (pending[evStaff] ||= []).splice(0)) Object.assign(ev, d);
          voice.push(ev);
          lastEv[v] = ev;
          lastOnStaff[evStaff] = ev;
          if (!grace) {
            cursor = add(cursor, q);
            voiceEnd[v] = cursor;
          }
          break;
        }
        default: break;
      }
    }
    // directions after the last note of their staff hang on that note
    for (const s of Object.keys(pending)) for (const d of pending[s]) if (lastOnStaff[s]) Object.assign(lastOnStaff[s], d);
    // a bar keeps its real length when it is not its meter's: a pickup, and
    // also what MuseScore writes with no flag at all — a cadenza bar (Ballade
    // No. 1's 29-note run is two bars of 4/4 long) and the halves of a bar
    // split at a repeat sign (Turkish March, 17 of them). Padding a short one
    // to the meter wrote rests into the music; an overlong one read overfull.
    // Measured on the model's exact values, not the XML's divisions: the
    // Ballade's 29:16 run is 132 divisions a note, 3828 for what is 8 quarters.
    // A bar rest has no length of its own yet, so it takes no part.
    const lenOf = (voice) => voice.reduce((t, ev) => (ev.dur[0] === "measure" ? t : add(t, eventQuarters(ev))), ZERO);
    const longest = Object.values(m.voices).reduce((a, voice) => { const l = lenOf(voice); return cmp(l, a) > 0 ? l : a; }, ZERO);
    const meter = measureQuarters(attrs.time || attrsAt(score, score.measures.length - 1).time);
    if (cmp(longest, ZERO) > 0 && (mx.attrs.implicit === "yes" || cmp(longest, meter) !== 0)) m.actual = longest;
    if (Object.keys(attrs).length) m.attrs = attrs;
    firstAttrs = false;
    score.measures.push(m);
  }
  // measure rests need their bar's length
  score.measures.forEach((m, mi) => {
    const len = measureLength(score, mi);
    for (const voice of Object.values(m.voices)) for (const ev of voice) if (ev.dur[0] === "measure") ev._measureQ = len;
  });
  normalize(score);
  // Keep imported beam overrides only when they differ from meter beaming.
  score.measures.forEach((m,mi)=>Object.values(m.voices).forEach(voice=>{
    const automatic=beamPlan(voice,voiceOnsets(voice),attrsAt(score,mi).time);
    voice.forEach((ev,i)=>{if(ev.beams && JSON.stringify(ev.beams)===JSON.stringify(automatic[i]))delete ev.beams;});
  }));
  return score;
}

// does this part number voices per staff (voice 1 on staff 2 = a second-staff voice 1)?
// If any staff-2 note already uses voice 5+, the file follows the 1-4 / 5-8 rule.
let _splitCache = new WeakMap();
function hasVoiceStaffSplit(part) {
  if (_splitCache.has(part)) return _splitCache.get(part);
  let split = false;
  for (const mx of children(part, "measure")) {
    for (const n of children(mx, "note")) {
      if (Number(textOf(n, "voice") || 1) >= 5) { split = true; break; }
    }
    if (split) break;
  }
  _splitCache.set(part, split);
  return split;
}

// a duration with no <type>: the closest plain or dotted value
function guessType(q) {
  return exactType(q) || ["quarter", 0];
}

// the plain or dotted value that lasts exactly q, or null
function exactType(q) {
  for (const type of Object.keys(TYPES)) {
    for (const dots of [0, 1, 2]) {
      if (cmp(eventQuarters({ dur: [type, dots] }), q) === 0) return [type, dots];
    }
  }
  return null;
}
