import { useEffect, useState } from 'react';

/** Time before "Connexion au serveur…" is shown, so a quick answer does not make the message blink. */
export const SLOW_AFTER_MS = 1000;

/**
 * True once `waiting` has lasted SLOW_AFTER_MS. A hosted API on a free plan can take up to a minute to wake
 * up (docs/HOSTING.md): the person is then told that the app is connecting to the server.
 */
export function useSlow(waiting: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  return slow;
}
