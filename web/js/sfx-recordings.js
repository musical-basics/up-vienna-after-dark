// Lionel's recorded-effect picks. Source, license and preparation details live
// beside these local WAVs in lab-assets/sfx-samples/{manifest.json,CREDITS.md}.
export const SFX_RECORDINGS = Object.freeze({
  backOnTrack: 'glockenspiel',
  comboBreaker: 'drawer-close',
  cashRegister: 'cash-register',
  applause: 'hall-applause',
  fanfare: 'wind-chime',
});

const recordings = new Map();
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_SECONDS = 16;
let decoder;

// Shared by gameplay, the lab and exported replays: decode each prepared
// recording once at 44.1 kHz, independent of the playback context's rate.
// Failed loads leave the cache so a later explicit attempt can retry.
export function loadSfxRecording(sample) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sample)) {
    return Promise.reject(new Error('Invalid sound recording ID'));
  }
  if (!recordings.has(sample)) {
    const job = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(new URL(`../lab-assets/sfx-samples/${sample}.wav`, import.meta.url), { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('Recording is too large');
        const bytes = await response.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) throw new Error('Invalid recording size');
        decoder ||= new OfflineAudioContext(2, 1, 44100);
        const buffer = await decoder.decodeAudioData(bytes);
        if (!buffer.length || buffer.duration > MAX_SECONDS || buffer.numberOfChannels > 2) {
          throw new Error('Recording exceeds the audio limits');
        }
        return buffer;
      } catch (error) {
        throw new Error(`Sound recording "${sample}" could not load. Try again.`, { cause: error });
      } finally {
        clearTimeout(timeout);
      }
    })();
    recordings.set(sample, job);
    job.catch(() => { if (recordings.get(sample) === job) recordings.delete(sample); });
  }
  return recordings.get(sample);
}
