import { strict as assert } from 'node:assert';
import { it } from 'node:test';
import { categoryLabel } from './category.ts';

it('translates the categories of the demo, and shows another one as written', () => {
  const t = ((key: string) => `[${key}]`) as Parameters<typeof categoryLabel>[0];
  assert.equal(categoryLabel(t, 'cafe'), '[categories.cafe]');
  assert.equal(categoryLabel(t, 'bibliothèque'), 'bibliothèque');
  assert.equal(categoryLabel(t, 'constructor'), 'constructor');
});
