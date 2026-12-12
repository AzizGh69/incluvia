import type { Api } from './contract.ts';
import { ApiError, ERROR_CODES } from './types.ts';

/** Whether the browser says it has no connection. Unknown (no navigator) counts as online. */
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** What sends something: refused at once when offline, with a clear text, and nothing typed is lost. */
const SENDS = ['signUp', 'logIn', 'postReview', 'reportReview', 'askAssistant', 'transcribe'] as const;

/**
 * Refuses the requests that send something while the browser is offline, with the `offline` code.
 * The fake API answers from the browser itself, so without this it would post a review offline, as
 * the real API never could. The screens show a clear text and keep what was typed.
 */
export function refuseWhenOffline(api: Api, offline: () => boolean = isOffline): Api {
  const guarded: Api = { ...api };
  for (const name of SENDS) {
    const send = api[name] as (...args: unknown[]) => Promise<unknown>;
    (guarded as unknown as Record<string, unknown>)[name] = (...args: unknown[]) => (
      offline()
        ? Promise.reject(new ApiError(0, { code: ERROR_CODES.offline, message: 'Offline: nothing was sent.', fields: [] }))
        : send(...args)
    );
  }
  return guarded;
}
