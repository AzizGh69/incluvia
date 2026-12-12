import { expect, it } from 'vitest';
import { z } from 'zod';
import { placeDetailsSchema, placeSchema, reviewSchema, reviewsSchema, sessionSchema } from '../api/api';
import { example } from './server';

/* Reads the contract of the backend itself: it fails when one side changes without the other. */
it.each<[string, string, string, z.ZodType]>([
  ['post', '/api/auth/login', '200', sessionSchema],
  ['post', '/api/auth/signup', '201', sessionSchema],
  ['get', '/api/establishments', '200', z.array(placeSchema)],
  ['get', '/api/establishments/{establishment_id}', '200', placeDetailsSchema],
  ['get', '/api/establishments/{establishment_id}/reviews', '200', reviewsSchema],
  ['post', '/api/establishments/{establishment_id}/reviews', '201', reviewSchema],
])('%s %s: our schema accepts the example of the backend', (method, path, status, schema) => {
  const value = example(method, path, status);
  expect(value).toBeDefined();
  expect(schema.safeParse(value).error?.issues ?? []).toEqual([]);
});
