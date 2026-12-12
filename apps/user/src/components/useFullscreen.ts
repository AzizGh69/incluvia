import { useCallback, useSyncExternalStore, type RefObject } from 'react';

const subscribe = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
};
const isFullscreen = () => document.fullscreenElement !== null;

/**
 * Full screen for one element. `supported` is false where the browser cannot do it,
 * such as Safari on iPhone, so the button can be left out there.
 */
export function useFullscreen(target: RefObject<HTMLElement | null>) {
  const active = useSyncExternalStore(subscribe, isFullscreen);
  const toggle = useCallback(() => {
    const request = document.fullscreenElement ? document.exitFullscreen() : target.current?.requestFullscreen();
    // The browser may refuse, for example inside a frame. Nothing else to do then.
    request?.catch(() => {});
  }, [target]);
  return { supported: document.fullscreenEnabled, active, toggle };
}
