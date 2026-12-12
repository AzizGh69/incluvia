import type { ErrorCode, FieldError } from './types';

/** An error answered by the API. Test `code`, never `message` (which is in English, for developers). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly fields: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
