import { useCallback, useEffect, useRef, useState } from 'react';
import { canReadAloud, prepareVoice, speak, type Playback } from '../api';
import type { Language } from '../api/types';

/**
 * Reading the answers aloud (D-26): off by default and never saved, one answer at a time, always
 * stoppable. The text stays on screen. A new sentence takes a few seconds to prepare (D-40).
 */
export function useReadAloud(onError: (messageId: string, error: unknown) => void) {
  const [enabled, setEnabled] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  /** True until the voice of `playingId` is ready. */
  const [preparing, setPreparing] = useState(false);
  const playback = useRef<Playback | null>(null);
  /** Counts the readings, so one stopped before its voice was ready never starts. */
  const turn = useRef(0);
  const supported = canReadAloud();

  const stop = useCallback(() => {
    turn.current += 1;
    playback.current?.stop();
    playback.current = null;
    setPlayingId(null);
    setPreparing(false);
  }, []);

  const play = useCallback(async (id: string, text: string, language: Language) => {
    stop();
    const mine = turn.current;
    setPlayingId(id);
    setPreparing(true);
    try {
      const current = await speak(text, language);
      if (mine !== turn.current) return current.stop();
      playback.current = current;
      setPreparing(false);
      await current.finished;
      if (playback.current === current) {
        playback.current = null;
        setPlayingId(null);
      }
    } catch (error) {
      if (mine !== turn.current) return;
      setPlayingId(null);
      setPreparing(false);
      onError(id, error);
    }
  }, [stop, onError]);

  useEffect(() => stop, [stop]);

  const toggle = useCallback(() => {
    if (enabled) stop();
    else prepareVoice();
    setEnabled(!enabled);
  }, [enabled, stop]);

  return { supported, enabled, toggle, playingId, preparing, play, stop };
}
