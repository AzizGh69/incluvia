import { useSyncExternalStore } from 'react';

const KEY = 'dauphine-admin:simulated-offline';
const listeners = new Set<() => void>();

/** Demo only: cuts this tab from the API, to show what happens without a connection. Survives a refresh. */
export function simulateOffline(offline: boolean) {
  if (offline) sessionStorage.setItem(KEY, 'true');
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

export const isSimulatedOffline = () => sessionStorage.getItem(KEY) === 'true';
export const isOnline = () => navigator.onLine && !isSimulatedOffline();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export const useOnline = () => useSyncExternalStore(subscribe, isOnline);
export const useSimulatedOffline = () => useSyncExternalStore(subscribe, isSimulatedOffline);
