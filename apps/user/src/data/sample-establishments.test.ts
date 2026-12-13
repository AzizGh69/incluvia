import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import type { EstablishmentDetails, MapEstablishment } from '../api/types.ts';

/*
 * establishments.ts reads the sample file through a cast, which TypeScript cannot check. This test does:
 * every place has exactly the fields of the generated types (schema.ts, from backend/openapi.json).
 * The two records below stop the type-check when the contract adds or removes a field, so this list
 * and the sample file are updated with it.
 */
const MAP_FIELDS: Record<keyof MapEstablishment, true> = {
  id: true, name: true, category: true, city: true, position: true, scores: true, is_sample: true, distance_m: true,
  promo_codes: true,
};
const DETAILS_FIELDS: Record<keyof EstablishmentDetails, true> = {
  ...MAP_FIELDS,
  description: true, address: true, phone: true, criteria: true, review_count: true, average_stars: true, accessibility_feedback: true, verified_by: true,
};

const places = JSON.parse(readFileSync(new URL('./sample-establishments.json', import.meta.url), 'utf8')) as Record<string, unknown>[];

describe('sample establishments', () => {
  it('have exactly the fields of EstablishmentDetails', () => {
    assert.equal(places.length, 12);
    for (const place of places) assert.deepEqual(Object.keys(place).sort(), Object.keys(DETAILS_FIELDS).sort(), String(place.name));
  });

  it('have distance_m, null since the map does not search near a position', () => {
    for (const place of places) assert.equal(place.distance_m, null, String(place.name));
  });

  it('are all marked as sample data', () => {
    for (const place of places) assert.equal(place.is_sample, true, String(place.name));
  });
});
