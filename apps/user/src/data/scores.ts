import type { NeedCode } from '../api/types.ts';

/**
 * The accessibility dimensions this app shows, in order. Each has its own assessment, and they are never averaged:
 * an average would hide a barrier. The API also scores a fourth need (`sensory`) and an overall score; this version shows neither.
 */
export const NEEDS = ['mobility', 'vision', 'hearing'] as const satisfies readonly NeedCode[];
export type Need = (typeof NEEDS)[number];
