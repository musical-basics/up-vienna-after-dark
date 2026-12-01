// A ONE-SHOT SOUND LEAVES THE AUDIO GRAPH THE MOMENT IT FALLS SILENT.
//
// Every note, click and effect is a small chain of nodes (sources → filter →
// gain) wired into a long-lived bus. When the sources end, the chain stays
// wired to the bus, and Chrome goes on RENDERING it until a garbage collection
// happens to take it. With half a gigabyte of piano samples on the heap, that
// collection can be many minutes away. Measured 2026-09-18 with
// temp/pw/probe-piano-memory.js (a busy pedalled passage through the real
// engine, headless Chromium): the dead nodes pile up at ~100 a second, the audio
// thread's load climbs with them (15% at 15 s, 55% at a minute, 100% at two),
// and past 100% the piano crackles and the tab lags. The tab also grew ~110 MB a
// minute. The same climb on Salamander and on CFX Lite: it is the engine, not
// the recording.
//
// So each chain disconnects its LAST node from the bus once every source in
// it has ended. Unplugging the tail takes the whole chain out of the render
// at once: Chrome renders by pulling from the destination, and a chain with no
// path to it is never pulled. A source ends at its stop() time or at the end
// of its buffer, by which point the chain is silent (a released note has
// already ramped to -68 dB, a held one has run out of recording), so what is
// cut is at most a filter's few-millisecond tail far under the noise floor.
export function unplugWhenDone(sources, tail) {
  let left = sources.length;
  if (!left) return;
  const done = () => {
    if (--left > 0) return;
    try { tail.disconnect(); } catch { /* already unplugged */ }
  };
  for (const s of sources) s.addEventListener("ended", done, { once: true });
}
