import { useCallback, useEffect, useRef, useState } from 'react';
import { canReadAloud, speak, type Playback } from '../api';
import type { Language } from '../api/types';

/**
 * Reading the answers aloud (D-26): off by default and never saved, one answer at a time, always
 * stoppable. The text stays on screen. With the fake API it is the browser's voice (Q-18).
 */
export function useReadAloud(onError: (messageId: string, error: unknown) => void) {
  const [enabled, setEnabled] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const playback = useRef<Playback | null>(null);
  /** Counts the readings, so one stopped before its voice was ready never starts. */
  const turn = useRef(0);
  const supported = canReadAloud();

  const stop = useCallback(() => {
    turn.current += 1;
    playback.current?.stop();
    playback.current = null;
    setPlayingId(null);
  }, []);

  const play = useCallback(async (id: string, text: string, language: Language) => {
    stop();
    const mine = turn.current;
    setPlayingId(id);
    try {
      const current = await speak(text, language);
      if (mine !== turn.current) return current.stop();
      playback.current = current;
      await current.finished;
      if (playback.current === current) {
        playback.current = null;
        setPlayingId(null);
      }
    } catch (error) {
      if (mine !== turn.current) return;
      setPlayingId(null);
      onError(id, error);
    }
  }, [stop, onError]);

  useEffect(() => stop, [stop]);

  const toggle = useCallback(() => {
    if (enabled) stop();
    setEnabled(!enabled);
  }, [enabled, stop]);

  return { supported, enabled, toggle, playingId, play, stop };
}
