import { useCallback, useSyncExternalStore } from 'react';

/** Room for the list beside the map. */
export const WIDE = '(min-width: 1024px) and (min-height: 481px)';
/** A phone: panels are sheets at the bottom of the screen. */
export const PHONE = '(max-width: 639px)';
/** Little height: a page zoomed to 400 %, or a phone on its side (the `short:` classes of index.css). */
export const SHORT = '(max-height: 480px)';

/** Whether the screen matches a media query, kept up to date. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    const media = window.matchMedia?.(query);
    media?.addEventListener('change', onChange);
    return () => media?.removeEventListener('change', onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false);
}
