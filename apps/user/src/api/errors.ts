import { texts } from '../texts';

export class ApiError extends Error {
  readonly code: string;
  /** Names of the refused fields. */
  readonly fields: string[];
  constructor(code: string, fields: string[] = []) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.fields = fields;
  }
}

/** A sentence for the person using the screen. */
export function errorText(error: unknown): string {
  return (error instanceof ApiError && texts.errors[error.code]) || texts.unknownError;
}
