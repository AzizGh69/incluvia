import type { Playback } from './contract.ts';

/*
 * Plays the audio of the API. One player for the whole app: phones refuse a sound that starts long after the press,
 * unless the same player was already started by a press. `unlockPlayer` does that, without any sound.
 */

/** An empty WAV file. */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

let player: HTMLAudioElement | null = null;
let current: { done: () => void } | null = null;

export const canPlayAudio = () => typeof Audio !== 'undefined';

/** To call while the person presses a button, before waiting for the audio. */
export function unlockPlayer() {
  if (!canPlayAudio() || current) return;
  player ??= new Audio();
  player.src = SILENCE;
  void Promise.resolve(player.play()).catch(() => {});
}

export async function playAudio(audio: Blob): Promise<Playback> {
  current?.done();
  player ??= new Audio();
  const sound = player;
  const url = URL.createObjectURL(audio);
  let finish = () => {};
  const finished = new Promise<void>((resolve) => { finish = resolve; });
  const reading = {
    done() {
      if (current !== reading) return;
      current = null;
      sound.onended = sound.onerror = null;
      sound.pause();
      URL.revokeObjectURL(url); // Dropped when it ends or is stopped.
      finish();
    },
  };
  current = reading;
  sound.onended = sound.onerror = reading.done;
  sound.src = url;
  try {
    await sound.play();
  } catch (error) {
    if (current !== reading) return { finished, stop: reading.done }; // Stopped while starting.
    reading.done();
    throw error;
  }
  return { finished, stop: reading.done };
}
