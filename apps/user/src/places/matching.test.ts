import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Place } from '../data/places.ts';
import { matchPlace, topMatches } from './matching.ts';

const place = (id: string, city: string, scores: [number, number, number] | null, category = 'cafe') => ({
  id, name: id, category, city, position: { longitude: 10.18, latitude: 36.8 }, verified: scores !== null,
  scores: scores && { overall: 9, sensory: 9, mobility: scores[0], vision: scores[1], hearing: scores[2] },
}) as unknown as Place;

const places = [
  place('barrier', 'Tunis', [2, 10, 10]), place('far', 'Sfax', [10, 10, 10]), place('near', 'La Marsa', [7, 9, 3]),
  place('listed', 'Tunis', null), place('shop', 'Tunis', [10, 10, 10], 'shop'),
];
const wish = { needs: ['mobility' as const], categories: ['cafe'], governorate: 'Tunis' };

test('the matches are verified places of the chosen kind, without a barrier for the need, the chosen area first', () => {
  assert.deepEqual(topMatches(places, wish).map((p) => p.id), ['near', 'far']);
});

test('several needs are never averaged: one low level is enough to leave a place out', () => {
  assert.deepEqual(topMatches(places, { ...wish, needs: ['mobility', 'hearing'] }).map((p) => p.id), ['far']);
});

test('a place nobody visited is something to check, not a barrier', () => {
  assert.deepEqual(matchPlace(places[3]!, wish).careful, [{ kind: 'need', need: 'mobility', level: 'none' }]);
});

test('without preferences nothing is put forward', () => {
  assert.deepEqual(topMatches(places, { needs: [], categories: [], governorate: null }), []);
});
