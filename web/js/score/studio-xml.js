// MusicXML mappings for the studio's text, harmony and notation commands.
import { escape, child, children, textOf, find } from './xml.js';
const KINDS={maj:'major',min:'minor',dim:'diminished',aug:'augmented',sus2:'suspended-second',sus4:'suspended-fourth',maj7:'major-seventh',dom7:'dominant',min7:'minor-seventh',minmaj7:'major-minor',hdim7:'half-diminished',dim7:'diminished-seventh',aug7:'augmented-seventh',dom9:'dominant-ninth',maj9:'major-ninth',min9:'minor-ninth'};
const pitch=(p,prefix)=>`<${prefix}-step>${p.step}</${prefix}-step>${p.alt?`<${prefix}-alter>${p.alt}</${prefix}-alter>`:''}`;
export function studioDirections(ev,staff) {
  const out=[];
  const direction=(content,placement='above')=>out.push(`<direction placement="${placement}"><direction-type>${content}</direction-type><staff>${staff}</staff></direction>`);
  for(const text of ev.systemText||[])direction(`<words font-weight="bold">${escape(text)}</words>`);
  if(ev.harmony){const h=ev.harmony;
    if(h.analysis)direction(`<words>${escape(h.symbol)}</words>`);
    else out.push(`<harmony><root>${pitch(h.root,'root')}</root><kind text="${escape(h.symbol.replace(/^[A-G](?:bb|b|#|x)?/, '').split('/')[0])}">${KINDS[h.quality]||'major'}</kind>${h.bass?`<bass>${pitch(h.bass,'bass')}</bass>`:''}${h.frame?`<frame><frame-strings>6</frame-strings><frame-frets>5</frame-frets>${h.frame.map((f,i)=>f>=0?`<frame-note><string>${6-i}</string><fret>${f}</fret></frame-note>`:'').join('')}</frame>`:''}<staff>${staff}</staff></harmony>`);
  }
  if(ev.figures)out.push(`<figured-bass>${ev.figures.map(f=>`<figure>${f.prefix?`<prefix>${escape(f.prefix)}</prefix>`:''}<figure-number>${escape(f.number)}</figure-number>${f.suffix?`<suffix>${escape(f.suffix)}</suffix>`:''}${f.extend?'<extend type="start"/>':''}</figure>`).join('')}</figured-bass>`);
  if(ev.ottava)direction(`<octave-shift type="${ev.ottava.type==='stop'?'stop':ev.ottava.down?'up':'down'}" size="${ev.ottava.size||8}" number="1"/>`);
  if(ev.line)direction(`<bracket type="${ev.line.type}" number="1" line-end="none" line-type="${ev.line.dashed?'dashed':'solid'}"/>`);
  return out.join('\n');
}
export function studioNotations(ev,ni) {
  if(ni)return '';
  const out=[];
  if(ev.fermata)out.push(`<fermata type="upright">${ev.fermata==='normal'?'':escape(ev.fermata)}</fermata>`);
  if(ev.ornament||ev.tremolo)out.push(`<ornaments>${ev.ornament?`<${ev.ornament}/>`:''}${ev.tremolo?`<tremolo type="single">${ev.tremolo}</tremolo>`:''}</ornaments>`);
  if(ev.arpeggio)out.push('<arpeggiate/>');
  if(ev.gliss)out.push(`<glissando type="${ev.gliss.type}" number="1" line-type="${ev.gliss.wavy?'wavy':'solid'}"/>`);
  if(ev.technical)out.push(`<technical>${ev.technical.map(t=>t==='harmonic'?'<harmonic><natural/></harmonic>':`<${t}/>`).join('')}</technical>`);
  return out.join('');
}
export function studioLyrics(ev) {
  return (ev.lyrics||[]).map(l=>`<lyric number="${l.verse}" placement="below"><syllabic>${l.syllabic||'single'}</syllabic><text>${escape(l.text)}</text>${l.extend?'<extend/>':''}</lyric>`).join('');
}
export function readStudioNote(el,ev) {
  const lyric=children(el,'lyric');
  if(lyric.length)ev.lyrics=lyric.map(l=>({verse:Number(l.attrs.number)||1,text:textOf(l,'text'),syllabic:textOf(l,'syllabic')||'single',...(child(l,'extend')?{extend:true}:{})}));
  const nots=child(el,'notations');if(nots){
    const fermata=child(nots,'fermata');if(fermata)ev.fermata=fermata.text.trim()||'normal';
    const orn=child(nots,'ornaments');
    const ornament=orn?.children.find(x=>['turn','inverted-turn','mordent','inverted-mordent','schleifer'].includes(x.tag));if(ornament)ev.ornament=ornament.tag;
    if(child(orn,'tremolo'))ev.tremolo=Number(textOf(orn,'tremolo'));
    if(child(nots,'arpeggiate'))ev.arpeggio=true;
    const gliss=child(nots,'glissando');if(gliss)ev.gliss={type:gliss.attrs.type,wavy:gliss.attrs['line-type']==='wavy'};
    const technical=children(nots,'technical').flatMap(t=>t.children.filter(x=>['up-bow','down-bow','harmonic','open-string','stopped','snap-pizzicato'].includes(x.tag)).map(x=>x.tag));if(technical.length)ev.technical=technical;
  }
  const head=textOf(el,'notehead');if(head&&head!=='normal')ev.notehead=head;
  const beams=children(el,'beam');if(beams.length)ev.beams=beams.map(x=>x.text.trim());
  if(el.attrs['print-object']==='no')ev.visible=false;
  if(el.attrs.color)ev.color=el.attrs.color;
  if(el.attrs['relative-x']||el.attrs['relative-y'])ev.offset={x:Number(el.attrs['relative-x']||0),y:Number(el.attrs['relative-y']||0)};
}
export function readStudioDirection(dt,d) {
  const octave=child(dt,'octave-shift');if(octave)d.ottava={type:octave.attrs.type==='stop'?'stop':'start',size:Number(octave.attrs.size)||8,down:octave.attrs.type==='up'};
  const line=child(dt,'bracket');if(line)d.line={type:line.attrs.type,dashed:line.attrs['line-type']==='dashed'};
}
export function readHarmony(el) {
  const root=child(el,'root');if(!root)return null;
  const rootPitch={step:textOf(root,'root-step'),alt:Number(textOf(root,'root-alter')||0)};
  const kind=child(el,'kind'),quality=Object.entries(KINDS).find(([,v])=>v===kind?.text.trim())?.[0]||'maj';
  const suffixes={maj:'',min:'m',dom7:'7',min7:'m7',maj7:'maj7'};
  const symbol=rootPitch.step+({0:'',1:'#','-1':'b',2:'x','-2':'bb'}[rootPitch.alt]||'')+(kind?.attrs.text??suffixes[quality]??quality);
  const h={root:rootPitch,quality,symbol};const bass=child(el,'bass');if(bass){h.bass={step:textOf(bass,'bass-step'),alt:Number(textOf(bass,'bass-alter')||0)};h.symbol+='/'+h.bass.step+({0:'',1:'#','-1':'b'}[h.bass.alt]||'');}
  const frame=child(el,'frame');if(frame){h.frame=[-1,-1,-1,-1,-1,-1];for(const n of children(frame,'frame-note'))h.frame[6-Number(textOf(n,'string'))]=Number(textOf(n,'fret'));}
  return h;
}
export function readFigures(el){return children(el,'figure').map(f=>({number:textOf(f,'figure-number'),...(textOf(f,'prefix')?{prefix:textOf(f,'prefix')}:{}) ,...(textOf(f,'suffix')?{suffix:textOf(f,'suffix')}:{}) ,...(child(f,'extend')?{extend:true}:{})}));}
