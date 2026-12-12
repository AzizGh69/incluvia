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
export type FieldError = Schemas['FieldError'];
export type SignUp = Schemas['SignUp'];
export type LogIn = Schemas['LogIn'];
export type Session = Schemas['Session'];
export type CurrentAccount = Schemas['CurrentAccount'];
export type Language = Schemas['Language'];
export type Position = Schemas['Position'];

// The user assistant (CONTEXT.md 8.9).
export type AssistantQuestion = Schemas['AssistantQuestion'];
export type AssistantReply = Schemas['AssistantReply'];
export type ChatMessage = Schemas['ChatMessage'];
export type HistoryMessage = Schemas['HistoryMessage'];
export type RecommendedPlace = Schemas['RecommendedPlace'];
export type MapAction = AssistantReply['actions'][number];
/** A reply as the screens get it. `demo` is not from the API: the fake assistant gave it (api/demoFallback.ts). */
export type AssistantAnswer = AssistantReply & { demo?: boolean };
export type Transcription = Schemas['Transcription'];

/** Paging of the list routes, such as the reviews: `limit` items from `offset`, newest first. */
export interface Paging {
  limit: number;
  offset: number;
}

/** An error as the API sends it. Test its `code`, as the contract says (for example `not_found`). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** The invalid fields, such as `comment` for `bad_words`. Their `message` is for developers, like `message`. */
  readonly fields: FieldError[];

  constructor(status: number, body: ErrorResponse) {
    super(body.message);
    this.status = status;
    this.code = body.code;
    this.fields = body.fields ?? [];
  }
}

/** The error codes the user app tests. All but `network_error`, `no_voice` and `offline` come from backend/app/errors.py. */
export const ERROR_CODES = {
  /** No session, or it expired (for example on /auth/me or when posting a review). */
  notLoggedIn: 'not_logged_in',
  /** Login only: unknown email or wrong password, with the same answer for both. */
  invalidCredentials: 'invalid_credentials',
  /** The account's role cannot use the route, such as a business account posting a review. */
  forbidden: 'forbidden',
  notFound: 'not_found',
  conflict: 'conflict',
  fileTooLarge: 'file_too_large',
  invalidInput: 'invalid_input',
  badWords: 'bad_words',
  /** The server cannot store or read images now. A review without an image still works. */
  imagesUnavailable: 'images_unavailable',
  tooManyRequests: 'too_many_requests',
  /** The assistant or the voice cannot answer now (Gemini or the voice tool unavailable). */
  aiUnavailable: 'ai_unavailable',
  /** A route that the backend documents but does not answer yet, such as the assistant. */
  notBuilt: 'not_built',
  /** Not from the API: this device has no voice to read the text aloud (speechSynthesis). */
  noVoice: 'no_voice',
  /** Not from the API: the request did not reach it (no connection, server down). */
  network: 'network_error',
  /** Not from the API: the browser is offline, so nothing was sent (api/offline.ts). */
  offline: 'offline',
} as const;

export const isNotFound = (error: unknown) => error instanceof ApiError && error.code === ERROR_CODES.notFound;
