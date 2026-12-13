import { governorateOf } from '../data/governorates.ts';
import type { ScoreLevel } from '@dauphine-ey/ui';
import { needLevel } from '../data/dimensions.ts';
import type { Place } from '../data/places.ts';
import type { Need } from '../data/scores.ts';

/** What the person told us. Kept on their device only: a need can reveal a disability (CONTEXT.md 8). */
export interface Preferences { needs: Need[]; categories: string[]; governorate: string | null }
export const NO_PREFERENCES: Preferences = { needs: [], categories: [], governorate: null };

export const hasPreferences = ({ needs, categories, governorate }: Preferences) =>
  needs.length > 0 || categories.length > 0 || governorate !== null;

/** One plain reason why a place does, or does not, match. It is said in words; there is no matching score. */
export type Reason =
  | { kind: 'need'; need: Need; level: ScoreLevel }
  | { kind: 'category'; category: string }
  | { kind: 'governorate'; governorate: string };

export interface Match { good: Reason[]; careful: Reason[] }

/** Compares a place with each preference on its own. Not assessed is something to check, never a barrier. */
export function matchPlace(place: Place, { needs, categories, governorate }: Preferences): Match {
  const match: Match = { good: [], careful: [] };
  for (const need of needs) {
    const level = needLevel(place, need);
    match[level === 'high' || level === 'mid' ? 'good' : 'careful'].push({ kind: 'need', need, level });
  }
  if (categories.includes(place.category)) match.good.push({ kind: 'category', category: place.category });
  if (governorate !== null) {
    const own = governorateOf(place);
    match[own === governorate ? 'good' : 'careful'].push({ kind: 'governorate', governorate: own });
  }
  return match;
}

/**
 * The best matches, best first: places of the chosen kinds, verified for every chosen need without a low level.
 * Those of the chosen governorate come first, then the place whose weakest chosen need is the strongest. Nothing else is
 * hidden: the other places stay on the map and in the list.
 */
export function topMatches(places: Place[], preferences: Preferences, count = 3): Place[] {
  if (!hasPreferences(preferences)) return [];
  const { needs, categories, governorate } = preferences;
  const weakest = (place: Place) => Math.min(...needs.map((need) => place.scores?.[need] ?? 0));
  const here = (place: Place) => Number(governorate !== null && governorateOf(place) === governorate);
  return places
    .filter((p) => p.verified && (categories.length === 0 || categories.includes(p.category)))
    .filter((p) => needs.every((need) => ['high', 'mid'].includes(needLevel(p, need))))
    .filter((p) => needs.length > 0 || categories.length > 0 || here(p))
    .sort((a, b) => here(b) - here(a) || (needs.length > 0 ? weakest(b) - weakest(a) : 0) || a.name.localeCompare(b.name))
    .slice(0, count);
}
