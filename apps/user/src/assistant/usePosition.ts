import { useCallback, useEffect, useRef, useState } from 'react';
import type { Position } from '../api/types';

export type PositionState = 'none' | 'locating' | 'ready' | 'denied' | 'unavailable' | 'unsupported';

/** GeolocationPositionError.PERMISSION_DENIED */
const PERMISSION_DENIED = 1;

/**
 * The person's position, only after they press "Utiliser ma position". It then goes with each message, until they
 * press again or leave the page. It lives in memory only: it is never saved (D-41).
 */
export function usePosition() {
  const [state, setState] = useState<PositionState>('none');
  const position = useRef<Position | null>(null);
  /** The search in progress, so that a message sent meanwhile waits for it. */
  const search = useRef<Promise<void> | null>(null);
  /** Counts the searches, so one that was cancelled gives nothing. */
  const turn = useRef(0);

  // When the browser already blocks the position, the button is disabled from the start, until it is allowed again.
  useEffect(() => {
    if (!('geolocation' in navigator)) return setState('unsupported');
    let permission: PermissionStatus | null = null;
    let left = false;
    const follow = () => {
      if (permission?.state === 'denied') {
        turn.current += 1;
        position.current = null;
        setState('denied');
      } else setState((current) => (current === 'denied' ? 'none' : current));
    };
    navigator.permissions?.query({ name: 'geolocation' }).then((found) => {
      if (left) return;
      permission = found;
      follow();
      found.addEventListener?.('change', follow);
    }).catch(() => {}); // Some browsers cannot say it: the press on the button will.
    return () => {
      left = true;
      permission?.removeEventListener?.('change', follow);
    };
  }, []);

  const ask = useCallback(() => {
    const mine = ++turn.current;
    setState('locating');
    search.current = new Promise<void>((resolve) => {
      const end = (found: Position | null, next: PositionState) => {
        if (mine === turn.current) {
          position.current = found;
          setState(next);
        }
        resolve();
      };
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => end({ longitude: coords.longitude, latitude: coords.latitude }, 'ready'),
        (error) => end(null, error.code === PERMISSION_DENIED ? 'denied' : 'unavailable'),
        { maximumAge: 60_000, timeout: 15_000 },
      );
    });
  }, []);

  const forget = useCallback(() => {
    turn.current += 1;
    position.current = null;
    setState('none');
  }, []);

  /** The position for the message being sent. Waits for a search in progress. */
  const current = useCallback(async (): Promise<Position | null> => {
    await search.current;
    return position.current;
  }, []);

  return { state, ask, forget, current };
}
