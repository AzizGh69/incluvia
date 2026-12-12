/**
 * Short names for the API types the user app uses. They come from Aziz's contract (backend/openapi.json)
 * through schema.ts, which is generated: run `npm run api:types` after the contract changes, never edit it.
 */
import type { components } from './schema';

type Schemas = components['schemas'];

export type MapEstablishment = Schemas['MapEstablishment'];
export type EstablishmentDetails = Schemas['EstablishmentDetails'];
export type CriterionFinding = Schemas['CriterionFinding'];
export type CriterionCode = Schemas['CriterionCode'];
export type ResultCode = Schemas['ResultCode'];
export type NeedCode = Schemas['NeedCode'];
export type ScoreSet = Schemas['ScoreSet'];
export type Review = Schemas['Review'];
export type ReviewPage = Schemas['Page_Review_'];
export type PromoCode = Schemas['PromoCode'];
export type ErrorResponse = Schemas['ErrorResponse'];

/** Paging of the list routes, such as the reviews: `limit` items from `offset`, newest first. */
export interface Paging {
  limit: number;
  offset: number;
}

/** An error as the API sends it. Test its `code`, as the contract says (for example `not_found`). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, body: ErrorResponse) {
    super(body.message);
    this.status = status;
    this.code = body.code;
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.code === 'not_found';
