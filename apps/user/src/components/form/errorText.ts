import { ApiError, ERROR_CODES } from '../../api/types.ts';

/** The text of an error that concerns the whole form. The API's English `message` is never shown: its `code` picks the text. */
export type GeneralErrorKey =
  | 'errors.offline' | 'errors.network' | 'errors.tooMany' | 'errors.notFound' | 'errors.notBuilt' | 'errors.server' | 'errors.unknown';

/**
 * The codes every form shares. Each form handles its own first (401, 403, 409, 413, 422…), then this one:
 * 404 when the place or the review is gone, 429, 501 for a route not built yet, a server error (500, 502,
 * 503, also when a proxy answers without the contract's body), and no connection.
 */
export function generalErrorKey(error: unknown): GeneralErrorKey {
  if (!(error instanceof ApiError)) return 'errors.unknown';
  if (error.code === ERROR_CODES.offline) return 'errors.offline';
  if (error.code === ERROR_CODES.network) return 'errors.network';
  if (error.code === ERROR_CODES.tooManyRequests) return 'errors.tooMany';
  if (error.code === ERROR_CODES.notFound) return 'errors.notFound';
  if (error.code === ERROR_CODES.notBuilt) return 'errors.notBuilt';
  if (error.status >= 500) return 'errors.server';
  return 'errors.unknown';
}

/** The fields the API marked invalid, in the form's order. */
export const invalidFields = (error: unknown) => (error instanceof ApiError ? error.fields.map((f) => f.field) : []);
