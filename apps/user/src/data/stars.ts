/**
 * Review stars kept as a count and a sum, the way the API keeps them. The average is computed from these
 * two only, never from an average already rounded, and is rounded only where it is shown.
 */
export interface StarTotals {
  count: number;
  sum: number;
}

export const NO_STARS: StarTotals = { count: 0, sum: 0 };

/** The totals with these stars added. */
export function addStars(totals: StarTotals, stars: readonly number[]): StarTotals {
  return { count: totals.count + stars.length, sum: stars.reduce((sum, s) => sum + s, totals.sum) };
}

/** The exact average, or null when there is no review. */
export function averageStars({ count, sum }: StarTotals): number | null {
  return count === 0 ? null : sum / count;
}
