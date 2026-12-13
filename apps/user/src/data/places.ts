import type { EstablishmentDetails, MapEstablishment, ScoreSet } from '../api/types.ts';

/**
 * A place as the app shows it. `verified`: somebody visited it, so it has scores. Otherwise the business listed it and nobody
 * has checked it: `scores` is null, which means "not assessed yet" and never "not accessible".
 */
export type Place = Omit<MapEstablishment, 'scores'> & { scores: ScoreSet | null; verified: boolean };

/** What a business says about its own accessibility, by item (data/dimensions.ts). Never shown as verified. */
export type Declared = Record<string, string>;

export type PlaceDetails = Omit<EstablishmentDetails, 'scores' | 'verified_by'> & {
  scores: ScoreSet | null;
  verified: boolean;
  /** The kind of auditor, never a name (D-06). Null when the place is not verified, or when the API does not say. */
  verified_by: 'association' | 'incluvia' | null;
  declared: Declared;
};
