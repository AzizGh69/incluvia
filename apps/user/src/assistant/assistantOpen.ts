import { useSyncExternalStore } from 'react';

/** Whether the assistant is open. Kept apart, because both its button and the place's panel open it. */
let open = false;
let opener: Element | null = null;
const listeners = new Set<() => void>();

export function setAssistantOpen(next: boolean): void {
  if (open === next) return;
  if (next) opener = document.activeElement;
  open = next;
  listeners.forEach((listener) => listener());
}

/** What had the focus when it was opened, to give it back. Null when that is gone. */
export function assistantOpener(): HTMLElement | null {
  return opener instanceof HTMLElement && opener !== document.body && opener.isConnected ? opener : null;
}

export function useAssistantOpen(): boolean {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => open);
}
