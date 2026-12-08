// The music of a setting: one piece, gone round and round, its end laid over its
// beginning for a second and a half, faded between levels, and always under the
// piano. It is measured when it is read: whatever level a file was made at, its
// loudest half second sits CONFIG.music.under decibels below a medium piano note.
// No file: no music, and nothing said about it.
// where a piece really begins and ends, and how loud its loudest half second is. The
// end is where its last note has nearly died away: what rings on after that would be
// a hole at the join, so the beginning is laid over it.
export function measure(buf, M) {
  const n = buf.length, sr = buf.sampleRate, chs = [...Array(buf.numberOfChannels).keys()].map((i) => buf.getChannelData(i)), w = Math.max(1, Math.round(sr * 0.1)), win = [];
  for (let s = 0; s + w <= n; s += w) { let e = 0; for (const d of chs) for (let i = s; i < s + w; i += 2) e += d[i] * d[i]; win.push(Math.sqrt(e / (Math.ceil(w / 2) * chs.length))); }
  const mid = [...win].sort((x, y) => x - y)[win.length >> 1] || 0, quiet = mid * 10 ** (-9 / 20);
  let last = win.length - 1, a = 0, run = 0;
  // a second of nothing near the end, and then a last chord: the piece was over before it
  for (let i = Math.max(Math.floor(win.length * 0.85), win.length - 200); i < win.length; i++) { run = win[i] < mid * 10 ** (-26 / 20) ? run + 1 : 0; if (run >= 6) { last = i - run; break; } }
  while (last > win.length * 0.7 && win[last] < quiet) last--;
  const loud = (i) => chs.some((d) => Math.abs(d[i]) > 0.0012), most = Math.min(n >> 2, Math.round(sr * 0.4));
  while (a < most && !loud(a)) a++;                             // an encoder's silence, not a piece that begins softly
  if (a >= most) a = 0;
  // of the places the join could lie, a little before its last note or after, the one whose quietest moment is loudest
  const xw = Math.max(1, Math.round((Math.min(M.cross, (n / sr) / 3)) / 0.1)), a0 = Math.round(a / w);
  let end = Math.min(win.length, last + 5), best = -1;
  const places = [];
  for (let k = Math.max(xw + 4, last - 8); k <= Math.min(win.length, last + 8); k++) places.push(k);
  places.sort((p, q) => Math.abs(p - last - 2) - Math.abs(q - last - 2));          // the piece's own end first; another only when it is clearly better
  for (const k of places) {
    let low = 9;
    const v = []; for (let i = -4; i < xw + 4; i++) { const u = Math.min(1, Math.max(0, (i + 0.5) / xw)), A = i < xw ? win[k - xw + i] || 0 : 0, B = i >= 0 ? win[a0 + i] || 0 : 0; v.push(Math.hypot(A * Math.cos((u * Math.PI) / 2), B * Math.sin((u * Math.PI) / 2))); }
    for (let i = 0; i + 3 <= v.length; i++) low = Math.min(low, Math.hypot(v[i], v[i + 1], v[i + 2]));
    if (low > best * 1.04) { best = low; end = k; }
  }
  let top = 0;
  for (let i = 0; i + 5 <= win.length; i += 2) top = Math.max(top, Math.sqrt((win[i] ** 2 + win[i + 1] ** 2 + win[i + 2] ** 2 + win[i + 3] ** 2 + win[i + 4] ** 2) / 5));
  return { from: a / sr, to: Math.min(n / sr, (end * w) / sr), rms: top || mid };
}
export const cross = (p, M) => Math.min(M.cross, (p.to - p.from) / 3);
// equal power: together they are as loud as one
const N = 65;
export const RISE = Float32Array.from({ length: N }, (_, i) => Math.sin(((i / (N - 1)) * Math.PI) / 2)), FALL = Float32Array.from({ length: N }, (_, i) => Math.cos(((i / (N - 1)) * Math.PI) / 2));
// one time through p, from the moment `at`: into g, out of it at the end
export function shape(g, at, len, x, first) {
  if (first) g.gain.setValueAtTime(1, at); else { g.gain.setValueAtTime(0, at); g.gain.setValueCurveAtTime(RISE, at, x); }
  g.gain.setValueCurveAtTime(FALL, at + len - x, x);
}

export function createMusic(audio, M) {
  let cur = null, want = null, vol = 0.8, dipUntil = 0, bus = null, dip = null, token = 0, calm = 1;
  const cache = new Map();
  const ctx = () => audio.ctx;
  function ready() {
    if (!ctx() || !audio.master) return false;
    if (!bus) {
      bus = ctx().createGain(); dip = ctx().createGain();
      bus.gain.value = curve(vol);
      dip.connect(bus); bus.connect(audio.master);
    }
    return true;
  }
  const curve = (v) => Math.max(0, Math.min(1, v)) ** 1.6;
  async function read(url) {
    if (cache.has(url)) return cache.get(url);
    const job = (async () => {
      const r = await fetch(url);
      if (!r.ok) return null;
      const buf = await ctx().decodeAudioData(await r.arrayBuffer());
      return { buf, ...measure(buf, M) };
    })().catch(() => null);
    for (const k of cache.keys()) if (cache.size >= 2 && !(cur && cur.url === k)) cache.delete(k);      // decoded music is large: the last two are kept
    cache.set(url, job);
    return job;
  }
  const api = {
    get playing() { return cur ? cur.url : null; },
    get volume() { return vol; },
    get busGain() { return bus ? bus.gain.value : curve(vol); },
    get info() { return cur ? { url: cur.url, gain: cur.level, from: cur.piece.from, to: cur.piece.to, cross: cross(cur.piece, M), passes: cur.passes.length, dip: dip.gain.value, bus: bus.gain.value } : null; },
    setVolume(v) { vol = v; if (bus) bus.gain.setTargetAtTime(curve(v), ctx().currentTime, 0.05); },
    // url or null. Comes in, and what was playing goes out, over M.fade seconds
    async play(url) {
      want = url;
      if (cur && cur.url === url) return true;
      const my = ++token;
      if (cur) out(cur, M.fade);
      cur = null;
      if (!url || !ready()) return false;
      const piece = await read(url);
      if (my !== token || want !== url || !piece) return false;
      const c = ctx(), g = c.createGain();
      const level = Math.min(4, (M.note * 10 ** (-M.under / 20)) / Math.max(1e-4, piece.rms));
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.linearRampToValueAtTime(level, c.currentTime + M.fade);
      g.connect(dip);
      cur = { url, g, level, piece, passes: [], over: false };
      round(cur, c.currentTime + 0.02, true);
      return true;
    },
    stop() { want = null; token++; if (cur) out(cur, M.fade); cur = null; },
    // notes are being played: a little lower, and back when they stop
    note() {
      if (!dip) return;
      const t = ctx().currentTime;
      dipUntil = t + 0.5;
      dip.gain.cancelScheduledValues(t);
      dip.gain.setTargetAtTime(M.dip * calm, t, M.dipDown);
      dip.gain.setTargetAtTime(calm, dipUntil, M.dipUp / 3);
    },
    // a screen over the street: lower, but there
    hush(on) { calm = on ? 0.45 : 1; if (dip) { const t = ctx().currentTime; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(calm, t, 0.2); } },
  };
  // one time through, and the next one already waiting under its end: scheduled on
  // the audio clock, so a hidden tab's slow timers cannot open a hole
  function round(o, at, first = false) {
    const c = ctx(), p = o.piece, x = cross(p, M), len = p.to - p.from, src = c.createBufferSource(), g = c.createGain();
    src.buffer = p.buf;
    src.connect(g); g.connect(o.g);
    shape(g, at, len, x, first);
    src.start(at, p.from, len);
    const pass = { src, g, at };
    o.passes.push(pass);
    src.onended = () => { src.disconnect(); g.disconnect(); o.passes.splice(o.passes.indexOf(pass), 1); if (!o.over) round(o, o.last + len - x); };
    o.last = at;
    if (first) round(o, at + len - x);                       // always one ahead
  }
  function out(o, secs) { o.over = true; const t = ctx().currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, secs / 3); setTimeout(() => { for (const p of o.passes) { try { p.src.onended = null; p.src.stop(); p.src.disconnect(); } catch { /* already gone */ } } o.g.disconnect(); }, secs * 2200); }
  return api;
}
