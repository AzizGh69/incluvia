/**
 * An establishment as the user app reads it, following the data outline in CONTEXT.md 8.8.
 *
 * The field names are a proposal: they wait for Aziz to confirm them in the API contract (OpenAPI).
 * Only getEstablishments() in establishments.ts should need to change when the real API arrives.
 */

/** The four needs scored on every audit (D-05). `autism` is the autism / sensory need. */
export type NeedKey = 'mobility' | 'autism' | 'vision' | 'hearing';
/** What a score is about: one need, or the overall score. */
export type ScoreKey = 'overall' | NeedKey;

export const NEEDS: readonly NeedKey[] = ['mobility', 'autism', 'vision', 'hearing'];
export const SCORE_KEYS: readonly ScoreKey[] = ['overall', ...NEEDS];

/** A whole number from 0 to 10, higher is better (D-17), or null when it was not rated. */
export type Score = number | null;

export interface Establishment {
  id: string;
  name: string;
  /** Free text for now: the list of categories is still open (Q-12). */
  category: string;
  address: string;
  /**
   * Added for the list view, which shows the city. Not in section 8.8 yet: to confirm with Aziz,
   * or to derive from the address.
   */
  city: string;
  position: { lng: number; lat: number };
  /** Confirmed scores only: the overall score is always shown with the four need scores (5.3). */
  scores: Record<ScoreKey, Score>;
  /** Sample data must be identifiable as such (CONTEXT.md section 1). */
  sample: true;
}
