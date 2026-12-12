import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { HISTORY_MAX } from '../api/contract.ts';
import { historyToSend } from './history.ts';
import { runActions, type ActionTarget } from './runActions.ts';

const A = '20000000-0000-4000-8000-100000000001';
const B = '20000000-0000-4000-8000-100000000002';
const known = new Set([A, B]);

/** A map that records the calls it receives, in order. */
function recorder() {
  const calls: string[] = [];
  const target: ActionTarget = {
    showPlaces: (ids) => calls.push(`show ${ids.join(',')}`),
    focusPlace: (id) => calls.push(`focus ${id}`),
    moveMap: (center, zoom) => calls.push(`move ${center.longitude},${center.latitude} ${zoom}`),
    setFilters: ({ needs, minScore }) => calls.push(`filters ${needs.join(',')} ${minScore}`),
    clear: () => calls.push('clear'),
  };
  return { calls, target };
}

describe('running the map actions', () => {
  it('runs the five actions in the order of the reply', () => {
    const { calls, target } = recorder();
    const done = runActions([
      { type: 'clear' },
      { type: 'set_filters', needs: ['sensory'], criteria: [], min_score: 6 },
      { type: 'move_map', label: 'Tunis', center: { longitude: 10.1815, latitude: 36.8065 }, zoom: 12 },
      { type: 'show_places', establishment_ids: [A, B] },
      { type: 'focus_place', establishment_id: A },
    ], target, known);
    assert.deepEqual(calls, ['clear', 'filters sensory 6', 'move 10.1815,36.8065 12', `show ${A},${B}`, `focus ${A}`]);
    assert.deepEqual(done.map((d) => d.type), ['clear', 'set_filters', 'move_map', 'show_places', 'focus_place']);
  });

  it('skips an unknown type or place without stopping the others', () => {
    const { calls, target } = recorder();
    const done = runActions([
      { type: 'delete_everything' },
      null,
      'clear',
      { type: 'focus_place', establishment_id: 'not-a-place' },
      { type: 'show_places', establishment_ids: ['not-a-place', A, 42] },
      { type: 'show_places', establishment_ids: ['not-a-place'] },
      { type: 'move_map', label: 'Nowhere', center: { longitude: 'east', latitude: 1 }, zoom: 3 },
      { type: 'move_map', label: 'Space', center: { longitude: 10, latitude: 36 }, zoom: 99 },
      { type: 'set_filters', needs: ['sensory', 'flying'], criteria: [], min_score: 42 },
      { type: 'focus_place', establishment_id: B },
    ], target, known);
    assert.deepEqual(calls, [`show ${A}`, 'filters sensory null', `focus ${B}`]);
    assert.equal(done.length, 3);
  });

  it('does nothing with a reply that has no list of actions', () => {
    const { calls, target } = recorder();
    for (const actions of [undefined, null, {}, 'clear']) assert.deepEqual(runActions(actions, target, known), []);
    assert.deepEqual(calls, []);
  });

  it('keeps going when one action fails', () => {
    const { calls, target } = recorder();
    target.showPlaces = () => { throw new Error('map not ready'); };
    const done = runActions([{ type: 'show_places', establishment_ids: [A] }, { type: 'clear' }], target, known);
    assert.deepEqual(calls, ['clear']);
    assert.deepEqual(done, [{ type: 'clear' }]);
  });

  it('clears the map', () => {
    const { calls, target } = recorder();
    assert.deepEqual(runActions([{ type: 'clear' }], target, known), [{ type: 'clear' }]);
    assert.deepEqual(calls, ['clear']);
  });
});

describe('the history sent with a question', () => {
  it(`keeps only the last ${HISTORY_MAX} messages`, () => {
    const messages = Array.from({ length: 35 }, (_, i) => ({ author: i % 2 ? 'assistant' as const : 'user' as const, text: `m${i}` }));
    const history = historyToSend(messages);
    assert.equal(history.length, HISTORY_MAX);
    assert.equal(history[0]!.text, 'm15');
    assert.equal(history.at(-1)!.text, 'm34');
    assert.deepEqual(Object.keys(history[0]!).sort(), ['author', 'text']);
  });

  it('sends everything when the conversation is short, and cuts texts at the contract limit', () => {
    assert.deepEqual(historyToSend([]), []);
    assert.equal(historyToSend([{ author: 'user', text: 'x'.repeat(5000) }])[0]!.text.length, 4000);
  });
});
