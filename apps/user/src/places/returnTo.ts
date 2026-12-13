/**
 * What opened an establishment page, kept for the history entry it was opened from (React Router's
 * `location.key`). Coming back to that entry, with the page's link or the browser's back button, the
 * focus returns to the same link or marker, and the list to the same scroll position.
 */
export interface Opener {
  /** Empty for the trust page, which is about no place. */
  placeId: string;
  from: 'list' | 'marker' | 'card' | 'legend';
  /** The list's scroll position, when opened from the list. */
  scrollTop?: number;
}

const openers = new Map<string, Opener>();

export function rememberOpener(locationKey: string, opener: Opener): void {
  openers.set(locationKey, opener);
}

/** Kept, not removed, so going forward and back again finds it too. */
export function openerFor(locationKey: string): Opener | null {
  return openers.get(locationKey) ?? null;
}

/** The place's marker button, or the button of the group that holds it when markers are grouped. */
export function placeMarkerButton(placeId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-place-id="${placeId}"] button`)
    ?? document.querySelector<HTMLElement>(`[data-place-ids~="${placeId}"] button`);
}
