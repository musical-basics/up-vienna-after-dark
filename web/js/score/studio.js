// DOM-free commands used by the MuseScore workspace. Every edit is one undo step.
import { serialize, clone, normalize, validate, findEvent, newId, attrsAt, measureLength, eventQuarters, voiceOnsets, splitValue, staffOfVoice } from './model.js';
import { F, ZERO, add, sub, mul, cmp } from './frac.js';
import { parseChordSymbol, spellChord, spellMidi, midiOf } from './spell.js';
const copy = value => structuredClone(value);
export function transaction(ed, label, fn) {
  const before = serialize(ed.score), cursor = {...ed.cursor}, sel = ed.sel;
  try {
    fn(ed.score); normalize(ed.score);
    const errors = validate(ed.score);
    if (errors.length) throw new Error(errors[0]);
    if (JSON.stringify(before) === JSON.stringify(serialize(ed.score))) return false;
  } catch (error) { ed.score = clone(before); ed.cursor = cursor; ed.sel = sel; throw error; }
  ed.undoStack.push({score:before,cursor,sel,label:ed.lastAction || 'Start'});
  if (ed.undoStack.length > 200) ed.undoStack.shift();
  ed.redoStack.length = 0;
  ed.cursor.mi = Math.min(ed.cursor.mi, ed.score.measures.length - 1);
  ed._done(label);
  return true;
}
export function selectedEvents(ed, ids) {
  return [...new Set(ids?.length ? ids : ed.sel ? [ed.sel] : [])].map(id=>findEvent(ed.score,id)).filter(Boolean);
}
export function markEvents(ed, ids, property, value) {
  const found = selectedEvents(ed,ids);
  if (!found.length) throw new Error('Select a note or rest first.');
  return transaction(ed, `Set ${property}`, () => found.forEach(({ev})=>{if(value===null)delete ev[property];else ev[property]=copy(value);}));
}
export function setLyrics(ed, {verse=1, text='', from=ed.sel}={}) {
  const start = findEvent(ed.score,from);
  if (!start || start.ev.rest) throw new Error('Select the first sung note.');
  const stream = ed.score.measures.slice(start.mi).flatMap((m,i)=>(m.voices[start.voice]||[]).slice(i?0:start.idx)).filter(e=>!e.rest&&!e.grace&&!['stop','both'].includes(e.notes?.[0]?.tie));
  // Spaces advance a note; hyphens connect syllables; _ continues a melisma.
  const tokens = text.trim().match(/[^\s-]+-?|-/g)||[];
  if(tokens.length>stream.length)throw new Error(`The lyrics need ${tokens.length} notes; ${stream.length} are available in this voice.`);
  return transaction(ed,'Lyrics',()=>{
    let hyphen=false;
    if(!tokens.length){start.ev.lyrics=(start.ev.lyrics||[]).filter(l=>l.verse!==Number(verse));return;}
    tokens.forEach((token,i)=>{
      const nextHyphen=token.endsWith('-');
      const lyric={verse:Number(verse),text:token==='_'?'':token.replace(/-$/,''),syllabic:hyphen?(nextHyphen?'middle':'end'):(nextHyphen?'begin':'single')};
      if(token==='_') {lyric.extend=true; const prev=stream[i-1]?.lyrics?.find(l=>l.verse===Number(verse));if(prev)prev.extend=true;}
      const ev=stream[i];ev.lyrics=[...(ev.lyrics||[]).filter(l=>l.verse!==Number(verse)),lyric];hyphen=nextHyphen;
    });
  });
}
export function lyricsText(score,verse=1) {
  return score.measures.flatMap(m=>Object.entries(m.voices).sort((a,b)=>a[0]-b[0]).flatMap(([,v])=>v.flatMap(e=>(e.lyrics||[]).filter(l=>l.verse===verse).map(l=>(l.text||'_')+(['begin','middle'].includes(l.syllabic)?'-':''))))).join(' ').replace(/- /g,'-');
}
export function harmony(symbol,kind='chord') {
  if(kind!=='chord')return {symbol:symbol.trim(),analysis:kind};
  const [base,bass]=symbol.trim().split('/'), parsed=parseChordSymbol(base);
  if(!parsed)throw new Error('Use a chord such as C, F#m7, B♭maj7 (Bbmaj7), G7/B, or Csus4.');
  const bassPitch=bass?parseChordSymbol(bass):null;
  if(bass&&!bassPitch)throw new Error('The slash bass must be a pitch, such as G7/B.');
  return {symbol:symbol.trim(),...parsed,...(bassPitch?{bass:bassPitch.root}:{})};
}
export function realizeChords(ed,ids) {
  const events=selectedEvents(ed,ids).filter(x=>x.ev.harmony?.root);
  if(!events.length)throw new Error('Select notes or a measure range containing chord symbols.');
  return transaction(ed,'Realize chord symbols',()=>events.forEach(({ev})=>{
    const h=ev.harmony;ev.notes=spellChord(h.root,h.quality,0,4);if(h.bass)ev.notes.unshift({...h.bass,oct:3});delete ev.rest;
    if(ev.dur[0]==='measure')ev.dur=splitValue(ev._measureQ||F(4))[0];
  }));
}
export function exchangeVoices(ed,from,to,a=ed.cursor.mi,b=a) {
  const offset=4*(ed.staff-1),v1=String(from+offset),v2=String(to+offset);
  return transaction(ed,`Exchange voices ${from}–${to}`,score=>{
    for(const m of score.measures.slice(a,b+1)){const x=m.voices[v1];m.voices[v1]=m.voices[v2]||[];m.voices[v2]=x||[];}
  });
}
export function explode(ed,a=ed.cursor.mi,b=a) {
  return transaction(ed,'Explode chords into voices',score=>{
    for(const m of score.measures.slice(a,b+1)){
      const first=String(1+(ed.staff-1)*4), source=m.voices[first]||[], count=Math.max(1,...source.map(e=>e.notes?.length||0));
      if(count>4)throw new Error('Explode supports up to four notes per chord.');
      for(let i=1;i<count;i++)if(m.voices[Number(first)+i]?.some(e=>!e.rest))throw new Error('The destination voices contain notes. Clear them before exploding.');
      for(let i=0;i<count;i++)m.voices[Number(first)+i]=source.map(e=>{
        const ev=copy(e);if(i)ev.id=newId(score);const notes=[...(e.notes||[])].sort((x,y)=>midiOf(y)-midiOf(x));
        if(notes[i]){ev.notes=[notes[i]];delete ev.rest;}else{ev.rest=true;delete ev.notes;}
        return ev;
      });
    }
  });
}
export function implode(ed,a=ed.cursor.mi,b=a) {
  return transaction(ed,'Implode voices into chords',score=>{
    for(const m of score.measures.slice(a,b+1)){
      const first=1+(ed.staff-1)*4, voices=Array.from({length:4},(_,i)=>m.voices[first+i]||[]).filter(v=>v.some(e=>!e.rest));
      if(voices.length<2)continue;
      const signature=v=>v.map(e=>`${eventQuarters(e)}:${!!e.grace}`).join('|');
      if(voices.some(v=>signature(v)!==signature(voices[0])))throw new Error('Implode requires matching rhythms in the selected voices.');
      m.voices[first]=voices[0].map((e,i)=>{const ev=copy(e), seen=new Set();ev.notes=voices.flatMap(v=>v[i].notes||[]).filter(n=>{const p=midiOf(n);if(seen.has(p))return false;seen.add(p);return true;});if(ev.notes.length)delete ev.rest;else{ev.rest=true;delete ev.notes;}return ev;});
      for(let i=1;i<4;i++)delete m.voices[first+i];
    }
  });
}
function fragments(score,ev,q) {
  const values=splitValue(q);
  if(cmp(values.reduce((t,d)=>add(t,eventQuarters({dur:d})),ZERO),q)!==0)throw new Error('This split crosses a tuplet. Choose a tuplet boundary.');
  return values.map((dur,i)=>{const e=copy(ev);e.dur=dur;delete e._measureQ;delete e.tuplet;if(i)e.id=newId(score);return e;});
}
export function splitMeasure(ed) {
  const loc=findEvent(ed.score,ed.sel);if(!loc)throw new Error('Select the note before which to split.');
  const q=voiceOnsets(loc.measure.voices[loc.voice])[loc.idx],len=measureLength(ed.score,loc.mi);
  if(cmp(q,ZERO)<=0||cmp(q,len)>=0)throw new Error('Select a note inside the measure.');
  return transaction(ed,'Split measure',score=>{
    const m=score.measures[loc.mi],next={n:'',actual:sub(len,q),voices:{},marks:m.marks};delete m.marks;m.actual=q;
    for(const [v,voice]of Object.entries(m.voices)){
      const before=[],after=[];let t=ZERO;
      for(const ev of voice){const end=add(t,eventQuarters(ev));
        if(cmp(end,q)<=0)before.push(ev);else if(cmp(t,q)>=0)after.push(ev);else{
          const head=fragments(score,ev,sub(q,t)),tail=fragments(score,ev,sub(end,q));tail[0].id=newId(score);
          const all=[...head,...tail];all.forEach((e,i)=>(e.notes||[]).forEach(n=>{n.tie=i===0?'start':i===all.length-1?'stop':'both';}));before.push(...head);after.push(...tail);
        }t=end;
      }m.voices[v]=before;next.voices[v]=after;
    }score.measures.splice(loc.mi+1,0,next);renumber(score);
  });
}
export function joinMeasures(ed,a,b) {
  if(a===b)throw new Error('Select at least two measures.');
  return transaction(ed,'Join measures',score=>{
    const bars=score.measures.slice(a,b+1),first=bars[0];
    if(bars.slice(1).some(m=>m.tempo||m.attrs||m.marks?.repeat))throw new Error('Remove internal tempo, signature, clef, or repeat changes before joining.');
    const lengths=bars.map((m,i)=>measureLength(score,a+i));
    const keys=[...new Set(bars.flatMap(m=>Object.keys(m.voices)))];
    first.voices=Object.fromEntries(keys.map(v=>[v,bars.flatMap((m,i)=>(m.voices[v]||[{id:newId(score),dur:['measure',0],rest:true,_measureQ:lengths[i]}]).flatMap(e=>e.dur[0]==='measure'?fragments(score,e,lengths[i]):[e]))]));
    first.actual=lengths.reduce(add,ZERO);first.marks=bars.at(-1).marks;score.measures.splice(a+1,b-a);renumber(score);
  });
}
export function insertMeasures(ed,count,at) {
  if(!Number.isInteger(count)||count<1||count>256)throw new Error('Insert between 1 and 256 measures.');
  return transaction(ed,`Insert ${count} measures`,score=>{score.measures.splice(at,0,...Array.from({length:count},()=>({n:'',voices:{}})));if(at===0){score.measures[0].attrs=copy(attrsAt(score,count));delete score.measures[count].attrs;}renumber(score);});
}
export function removeTrailing(ed) {
  return transaction(ed,'Remove empty trailing measures',score=>{while(score.measures.length>1){const m=score.measures.at(-1);if(m.attrs||m.tempo||m.marks||Object.values(m.voices).some(v=>v.some(e=>!e.rest||Object.keys(e).some(k=>!k.startsWith('_')&&!['id','dur','rest'].includes(k)))))break;score.measures.pop();}renumber(score);});
}
export function resequence(ed,a=0,b=ed.score.measures.length-1) {
  return transaction(ed,'Resequence rehearsal marks',score=>{let n=0;for(const m of score.measures.slice(a,b+1))if(m.marks?.rehearsal){let label='',i=++n;while(i){i--;label=String.fromCharCode(65+i%26)+label;i=Math.floor(i/26);}m.marks.rehearsal=label;}});
}
export function grace(ed,slash=true) {
  const loc=findEvent(ed.score,ed.sel);if(!loc?.ev.notes)throw new Error('Select a note for the grace note to lead into.');
  return transaction(ed,'Insert grace note',score=>{const ev={id:newId(score),dur:['eighth',0],notes:[copy(loc.ev.notes[0])],grace:true,slash};delete ev.notes[0].tie;loc.measure.voices[loc.voice].splice(loc.idx,0,ev);ed.sel=ev.id;});
}
export function fillSlashes(ed,a,b) {
  return transaction(ed,'Fill with rhythmic slashes',score=>{for(let mi=a;mi<=b;mi++){const m=score.measures[mi],v=ed.cursor.voice, len=measureLength(score,mi);let q=ZERO,events=[];while(cmp(q,len)<0){const remain=sub(len,q),dur=cmp(remain,F(1))>=0?['quarter',0]:splitValue(remain)[0];if(!dur)throw new Error('The remaining duration cannot be notated.');events.push({id:newId(score),dur,notes:[{step:'B',alt:0,oct:4}],notehead:'slash'});q=add(q,eventQuarters({dur}));}m.voices[v]=events;}});
}
export function transposeSelection(ed,ids,semitones) {
  if(!Number.isInteger(semitones)||Math.abs(semitones)>48)throw new Error('Choose a transposition from −48 to +48 semitones.');
  return transaction(ed,'Transpose',()=>selectedEvents(ed,ids).forEach(({ev,mi})=>(ev.notes||[]).forEach(n=>{const p=midiOf(n)+semitones;if(p<12||p>127)throw new Error('Transposition would exceed the supported pitch range.');Object.assign(n,spellMidi(p,{fifths:attrsAt(ed.score,mi).key}));})));
}
export function span(ed,ids,type,value) {
  const found=selectedEvents(ed,ids).filter(x=>!x.ev.rest && x.voice === ed.cursor.voice);
  if(found.length<2)throw new Error('Select at least two notes to anchor the line.');
  return transaction(ed,`Add ${type}`,score=>{found[0].ev[type]={type:'start',...value};found.at(-1).ev[type]={type:'stop',...value};
    // a note holds its sounding pitch (MusicXML's rule) and the engraver draws it an
    // octave off under the line, so a new line moves what it covers on its staff by
    // its size: the notes stay where they are drawn and sound where the line says, as
    // in MuseScore (score/studio-performance.js)
    if(type==='ottava')shiftUnderLine(score,found[0],found.at(-1),(value.size===15?2:1)*(value.down?-1:1));});
}
// every note drawn on the line's staff from its first event to its last, by whole octaves
function shiftUnderLine(score,a,b,octaves) {
  const staff=staffOfVoice(a.voice),onset=(x)=>voiceOnsets(x.measure.voices[x.voice])[x.idx];
  const from=onset(a),to=onset(b);
  for(let mi=a.mi;mi<=b.mi;mi++)for(const [v,voice] of Object.entries(score.measures[mi].voices)){
    const on=voiceOnsets(voice);
    voice.forEach((ev,i)=>{
      if(!ev.notes||(mi===a.mi&&cmp(on[i],from)<0)||(mi===b.mi&&cmp(on[i],to)>0))return;
      for(const n of ev.notes)if((n.staff||staffOfVoice(v))===staff&&n.unpitched==null)n.oct+=octaves;
    });
  }
}
export function renumber(score){score.measures.forEach((m,i)=>m.n=String(i+1));}
export function setStyle(ed,style){return transaction(ed,'Change score style',score=>{score.layers.style={...score.layers.style,...style};});}
export function selectionScore(ed,a,b) {const score=clone(ed.score);score.measures=score.measures.slice(a,b+1);score.measures[0].attrs=copy(attrsAt(ed.score,a));renumber(score);return normalize(score);}
export function pasteScaled(ed,clip,factor=1) {
  if(!clip?.bars?.length)throw new Error('Copy a measure range first.');
  return transaction(ed,`Paste ${factor===0.5?'half':factor===2?'double':'original'} duration`,score=>{
    const keys=[...new Set(clip.bars.flatMap(b=>Object.keys(b.voices)))],at=ed.cursor.mi;
    for(const v of keys){
      let mi=at,q=ZERO,out=[];
      const flush=()=>{while(mi>=score.measures.length)score.measures.push({n:String(score.measures.length+1),voices:{}});score.measures[mi].voices[v]=out;mi++;q=ZERO;out=[];};
      for(const bar of clip.bars)for(const source of bar.voices[v]||[]){
        const ev=copy(source);ev.id=newId(score);
        if(ev.grace){out.push(ev);continue;}
        const original=ev.dur[0]==='measure'?measureLength(score,Math.min(mi,score.measures.length-1)):eventQuarters(ev);
        let remaining=mul(original,F(factor===0.5?1:factor,factor===0.5?2:1));
        const pieces=[];
        while(cmp(remaining,ZERO)>0){const len=measureLength(score,Math.min(mi,score.measures.length-1));const room=sub(len,q),take=cmp(remaining,room)<=0?remaining:room;
          const fs=fragments(score,ev,take);for(const e of fs){e.id=newId(score);pieces.push(e);out.push(e);}q=add(q,take);remaining=sub(remaining,take);if(cmp(q,len)===0)flush();}
        if(pieces.length>1&&!ev.rest)pieces.forEach((e,i)=>e.notes.forEach(n=>n.tie=i===0?'start':i===pieces.length-1?'stop':'both'));
      }if(out.length)flush();
    }renumber(score);ed.sel=null;
  });
}
export function regroup(ed,ids) {
  return transaction(ed,'Regroup rhythms',()=>selectedEvents(ed,ids).forEach(({ev})=>{delete ev.beams;delete ev.beam;}));
}
