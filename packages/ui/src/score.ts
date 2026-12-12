import type { ScoreLevel } from './i18n';

/**
 * Where each level starts, on the 0-10 scale (D-17). Placeholder values:
 * change them once the weights and calculation are decided (Q-05).
 */
export const SCORE_THRESHOLDS = { high: 8, mid: 5 } as const;

export function scoreLevel(score: number | null | undefined): ScoreLevel {
  if (score === null || score === undefined || Number.isNaN(score)) return 'none';
  if (score >= SCORE_THRESHOLDS.high) return 'high';
  if (score >= SCORE_THRESHOLDS.mid) return 'mid';
  return 'low';
}
