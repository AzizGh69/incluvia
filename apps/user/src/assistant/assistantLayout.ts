import { useSyncExternalStore } from 'react';
import { useMedia } from '../components/useMedia';

/** Where the assistant sits on a large screen: a bar at the bottom of the map (by default), or a panel on the side. */
export type Placement = 'bottom' | 'side';
const KEY = 'dauphine-ey.assistant-place';

function load(): Placement {
  try {
    return localStorage.getItem(KEY) === 'side' ? 'side' : 'bottom';
  } catch {
    return 'bottom';
  }
}

let placement: Placement = load();
/** The answer whose places are shown beside the map. Null when there is none, or when the person closed them. */
let shownAnswer: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const tell = () => listeners.forEach((listener) => listener());

export function setPlacement(next: Placement): void {
  placement = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private browsing can refuse storage: the choice lasts until the page closes.
  }
  tell();
}

export function showAnswerPlaces(id: string | null): void {
  if (shownAnswer === id) return;
  shownAnswer = id;
  tell();
}

/** Room for a bar at the bottom. A phone keeps its sheet. */
export const useCanDock = () => useMedia('(min-width: 640px) and (min-height: 481px)');

export function useDocked(): boolean {
  const room = useCanDock();
  return useSyncExternalStore(subscribe, () => placement) === 'bottom' && room;
}

/** The answer whose places take the end side of the map. Only with the bar: the side panel shows them in the conversation. */
export function useShownAnswer(): string | null {
  const docked = useDocked();
  const id = useSyncExternalStore(subscribe, () => shownAnswer);
  return docked ? id : null;
}
