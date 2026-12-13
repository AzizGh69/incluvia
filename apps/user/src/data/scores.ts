import type { NeedCode } from '../api/types.ts';

/**
 * The accessibility dimensions this app shows, in order. Each has its own assessment, and they are never averaged:
 * an average would hide a barrier. These are the three needs of every audit (D-52). The API also has an overall score, which this version does not show.
 */
export const NEEDS = ['mobility', 'vision', 'hearing'] as const satisfies readonly NeedCode[];
export type Need = (typeof NEEDS)[number];
