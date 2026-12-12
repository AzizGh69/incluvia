import type { NeedKey } from '@dauphine-ey/ui';
import type { NeedCode, ScoreSet } from '../api/types';

/** What a score is about: one need, or the overall score. The keys of the API's ScoreSet. */
export type ScoreKey = keyof ScoreSet;

/** The four needs scored on every audit (D-05), in the order they are shown. */
export const NEEDS = ['mobility', 'sensory', 'vision', 'hearing'] as const satisfies readonly NeedCode[];
export const SCORE_KEYS: readonly ScoreKey[] = ['overall', ...NEEDS];

// The API's need codes and the shared components' need keys must stay the same list.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
export const NEED_CODES_MATCH_UI: Same<NeedCode, NeedKey> = true;
