import { ApiError, ERROR_CODES } from '../../api/types';

/** The text of an error that concerns the whole form. The API's English `message` is never shown: its `code` picks the text. */
export type GeneralErrorKey = 'errors.offline' | 'errors.network' | 'errors.tooMany' | 'errors.unknown';

export function generalErrorKey(error: unknown): GeneralErrorKey {
  if (!(error instanceof ApiError)) return 'errors.unknown';
  if (error.code === ERROR_CODES.offline) return 'errors.offline';
  if (error.code === ERROR_CODES.network) return 'errors.network';
  if (error.code === ERROR_CODES.tooManyRequests) return 'errors.tooMany';
  return 'errors.unknown';
}

/** The fields the API marked invalid, in the form's order. */
export const invalidFields = (error: unknown) => (error instanceof ApiError ? error.fields.map((f) => f.field) : []);
