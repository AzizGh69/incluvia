/**
 * An establishment as the user app reads it, following the data outline in CONTEXT.md 8.8.
 *
 * The field names are a proposal: they wait for Aziz to confirm them in the API contract (OpenAPI).
 * The need keys and the score scale already follow his draft (PR #7) and packages/ui.
 * Only getEstablishments() in establishments.ts should need to change when the real API arrives.
 */
import type { NeedKey } from '@dauphine-ey/ui';

export type { NeedKey };

/** What a score is about: one need, or the overall score. */
export type ScoreKey = 'overall' | NeedKey;

/** The four needs scored on every audit (D-05). `sensory` is the autism / sensory need. */
export const NEEDS: readonly NeedKey[] = ['mobility', 'sensory', 'vision', 'hearing'];
export const SCORE_KEYS: readonly ScoreKey[] = ['overall', ...NEEDS];

/** Out of 10 with at most one decimal, higher is better (D-17), or null when it was not rated. */
export type Score = number | null;

export interface Establishment {
  id: string;
  name: string;
  /** Free text for now: the list of categories is still open (Q-12). */
  category: string;
  address: string;
  /** Shown in the list view. Also in Aziz's draft contract. */
  city: string;
  position: { lng: number; lat: number };
  /** Confirmed scores only: the overall score is always shown with the four need scores (5.3). */
  scores: Record<ScoreKey, Score>;
  /** Sample data must be identifiable as such (CONTEXT.md section 1). */
  sample: true;
}
