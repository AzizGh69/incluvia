import { useSyncExternalStore } from 'react';

/** Whether the preferences are open. The header, the list and the account menu can all open them. */
let open = false;
let opener: HTMLElement | null = null;
const listeners = new Set<() => void>();

export function setPreferencesOpen(next: boolean) {
  if (next) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  open = next;
  listeners.forEach((tell) => tell());
  // The button that opened them can be gone by then, such as one in a menu.
  if (!next) requestAnimationFrame(() => (opener?.isConnected ? opener : document.querySelector<HTMLElement>('[data-preferences-button]'))?.focus());
}

export function usePreferencesOpen() {
  return useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell); }, () => open);
}
