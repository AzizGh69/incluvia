import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlaceDetails } from '../data/places.ts';
import { needFacts } from './profileFacts.ts';

const finding = (criterion: string, needs: string[], result: string) => ({ criterion, needs, result, note: null, details: {} });
const place = {
  scores: { overall: 8, mobility: 4, sensory: 9, vision: 6, hearing: 7 },
  criteria: [
    finding('wheelchair_ramps', ['mobility'], 'not_met'), finding('spacing', ['mobility', 'vision'], 'met'),
    finding('table_height', ['mobility'], 'not_applicable'), finding('braille_menu', ['vision'], 'partly_met'),
  ],
} as unknown as PlaceDetails;

const codes = (list: { criterion: string }[]) => list.map((f) => f.criterion);

test('the facts for a need are its own score and findings, barriers included', () => {
  const facts = needFacts(place, 'mobility');
  assert.equal(facts.score, 4);
  assert.deepEqual(codes(facts.barriers), ['wheelchair_ramps']);
  assert.deepEqual(codes(facts.suitable), ['spacing']);
  assert.deepEqual(codes(facts.notApplicable), ['table_height']);
});

test('a need without any finding gets none, instead of a guess', () => {
  const facts = needFacts(place, 'hearing');
  assert.deepEqual([facts.barriers, facts.partly, facts.suitable, facts.notApplicable], [[], [], [], []]);
});
