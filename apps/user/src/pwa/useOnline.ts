import { useSyncExternalStore } from 'react';
import { isOffline } from '../api/offline.ts';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Whether the browser has a connection, updated when it is lost or comes back. */
export const useOnline = () => useSyncExternalStore(subscribe, () => !isOffline(), () => true);
