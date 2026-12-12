import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_STARS, addStars, averageStars } from './stars.ts';

test('the average of 5, 4 and 4 is 4.33…, not a value skewed by rounding', () => {
  const totals = addStars(addStars(addStars(NO_STARS, [5]), [4]), [4]);
  assert.deepEqual(totals, { count: 3, sum: 13 });
  assert.equal(averageStars(totals)?.toFixed(2), '4.33');
});

test('a new review is added to the real sum, not to a rounded average', () => {
  // Restaurant Exemple 2: 5, 3 and 3 stars, an average of 3.67 that the sample file rounds to 3.7.
  const sample = addStars(NO_STARS, [5, 3, 3]);
  const average = averageStars(addStars(sample, [4]));
  assert.equal(average, 15 / 4); // 3.75; from the rounded 3.7 it was (3.7 × 3 + 4) / 4 = 3.775, shown as 3.8.
});

test('no review gives no average', () => {
  assert.equal(averageStars(NO_STARS), null);
  assert.equal(averageStars(addStars(NO_STARS, [])), null);
});
