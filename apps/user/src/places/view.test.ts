import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchWithView, viewFromSearch } from './view.ts';

test('the view is read from the address, the map by default', () => {
  assert.equal(viewFromSearch('?view=list'), 'list');
  assert.equal(viewFromSearch(''), 'map');
  assert.equal(viewFromSearch('?view=map'), 'map');
  assert.equal(viewFromSearch('?view=other'), 'map');
});

test('the view is written to the address and keeps the other parameters', () => {
  assert.equal(searchWithView('?a=1', 'list').toString(), 'a=1&view=list');
  assert.equal(searchWithView('?a=1&view=list', 'map').toString(), 'a=1');
});

test('on a wide screen the list is open by default, and the address only says when it is closed', () => {
  assert.equal(viewFromSearch('', true), 'list');
  assert.equal(viewFromSearch('?view=map', true), 'map');
  assert.equal(searchWithView('', 'map', true).toString(), 'view=map');
  assert.equal(searchWithView('?view=map', 'list', true).toString(), '');
});
