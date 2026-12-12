/*
 * Tells when the person has finished speaking, from the loudness of the microphone (0 to 1), measured regularly.
 * The level of the room is learned as it goes, so that a noisy café is not taken for a voice.
 */

/** A pause this long ends the recording. Long on purpose: some people speak slowly, or look for their words. */
export const PAUSE_MS = 2000;
/** Nobody spoke at all. */
export const NO_SPEECH_MS = 10_000;

const QUIETEST_VOICE = 0.01;
/** A voice is this many times louder than the room. */
const ABOVE_ROOM = 2.5;
/** A shorter sound is a click or a cough. */
const SHORTEST_SPEECH_MS = 250;
/** How fast the level of the room can rise, for each second. It falls at once. */
const ROOM_RISE = 0.2;

export function createEndOfSpeech(startedAt: number) {
  let room = 0.004;
  let last = startedAt;
  let voiceMs = 0;
  let heardAt: number | null = null;

  /** True when the recording can stop. */
  return (level: number, now: number): boolean => {
    const elapsed = now - last;
    last = now;
    const voice = level > Math.max(QUIETEST_VOICE, room * ABOVE_ROOM);
    room = level < room ? level : room + (level - room) * Math.min(1, (ROOM_RISE * elapsed) / 1000);
    voiceMs = voice ? voiceMs + elapsed : 0;
    if (voiceMs >= SHORTEST_SPEECH_MS || (voice && heardAt !== null)) heardAt = now;
    return heardAt === null ? now - startedAt >= NO_SPEECH_MS : now - heardAt >= PAUSE_MS;
  };
}

/** Calls `onEnd` once, when the person has finished. Returns how to stop listening. Without Web Audio, does nothing. */
export function watchEndOfSpeech(stream: MediaStream, onEnd: () => void): () => void {
  if (typeof AudioContext === 'undefined') return () => {};
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  context.createMediaStreamSource(stream).connect(analyser); // Not connected to the speakers.
  void context.resume().catch(() => {});
  const samples = new Float32Array(analyser.fftSize);
  let ended: ReturnType<typeof createEndOfSpeech> | null = null;
  const timer = setInterval(() => {
    if (context.state !== 'running') return; // Nothing is measured yet: the person can still press to stop.
    analyser.getFloatTimeDomainData(samples);
    const level = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
    ended ??= createEndOfSpeech(performance.now());
    if (!ended(level, performance.now())) return;
    close();
    onEnd();
  }, 50);
  const close = () => {
    clearInterval(timer);
    if (context.state !== 'closed') void context.close().catch(() => {});
  };
  return close;
}
