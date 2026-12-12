import { useCallback } from 'react';
import { SCORE_KEYS, type ScoreKey } from '../data/scores';
import { usePlaces } from './PlacesContext';

/*
 * "Mon besoin" (proposed in issue #2, not decided): which score every marker shows.
 * All of its logic is here and in MyNeedSelect, so it is easy to change if the team decides otherwise.
 *
 * The choice stays in this device's localStorage only: it is never sent to a server and needs no account,
 * because a person's need can reveal a disability, which is sensitive data (CONTEXT.md 8).
 */
const STORAGE_KEY = 'dauphine-ey.my-need';

/** The saved choice, or the overall score. Safe when storage is blocked. */
export function loadMyNeed(): ScoreKey {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SCORE_KEYS.find((key) => key === saved) ?? 'overall';
  } catch {
    return 'overall';
  }
}

/** The chosen need and a setter that also saves it on the device. */
export function useMyNeed(): [ScoreKey, (need: ScoreKey) => void] {
  const { need, setNeedFilter } = usePlaces();
  const choose = useCallback((next: ScoreKey) => {
    setNeedFilter(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing or storage turned off: the choice simply lasts until the page is closed.
    }
  }, [setNeedFilter]);
  return [need, choose];
}
