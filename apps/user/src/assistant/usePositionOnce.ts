import { useCallback, useRef, useState } from 'react';
import type { Position } from '../api/types';

export type PositionState = 'none' | 'locating' | 'ready' | 'denied' | 'unsupported';

/**
 * The person's position, only after they press "Utiliser ma position", for one message only
 * (CONTEXT.md 8.9: used only with permission, not saved). It lives in memory until it is sent or cancelled.
 */
export function usePositionOnce() {
  const [state, setState] = useState<PositionState>('none');
  const position = useRef<Position | null>(null);

  const ask = useCallback(() => {
    if (!('geolocation' in navigator)) return setState('unsupported');
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        position.current = { longitude: coords.longitude, latitude: coords.latitude };
        setState('ready');
      },
      () => setState('denied'),
      { maximumAge: 60_000, timeout: 15_000 },
    );
  }, []);

  const forget = useCallback(() => {
    position.current = null;
    setState('none');
  }, []);

  /** The position for the message being sent, then forgotten. */
  const take = useCallback((): Position | null => {
    const taken = position.current;
    position.current = null;
    if (taken) setState('none');
    return taken;
  }, []);

  return { state, ask, forget, take };
}
