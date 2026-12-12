import { ApiError, ERROR_CODES } from '../api/types.ts';

/** The text to show for an assistant error, chosen from its `code`, never from the API's English message. */
export function assistantErrorKey(error: unknown) {
  const code = error instanceof ApiError ? error.code : null;
  switch (code) {
    case ERROR_CODES.tooManyRequests: return 'assistant.errors.tooMany';
    case ERROR_CODES.notBuilt:
    case ERROR_CODES.aiUnavailable: return 'assistant.errors.unavailable';
    case ERROR_CODES.fileTooLarge: return 'assistant.errors.fileTooLarge';
    case ERROR_CODES.invalidInput: return 'assistant.errors.invalid';
    case ERROR_CODES.noVoice: return 'assistant.voice.noVoice';
    case ERROR_CODES.offline: return 'errors.offline';
    case ERROR_CODES.network: return 'errors.network';
    default: return 'errors.unknown';
  }
}
