import type { Api } from './contract.ts';
import { createHttpApi } from './http.ts';
import { createMockApi } from './mock.ts';

/*
 * The one switch between the fake API and the real one: VITE_API_URL (in apps/user/.env.local).
 * Empty: the fake API of mock.ts. Set, for example to http://localhost:8000: Aziz's API.
 * Screens import from here only, so they do not change.
 */
const apiUrl = import.meta.env.VITE_API_URL?.trim();
const fake = apiUrl ? null : createMockApi({ storage: sessionStorage, delayMs: 500 });

export const usingFakeApi = fake !== null;
export const api: Api = fake ?? createHttpApi(apiUrl!);
export const { signUp, logIn, getMe, postReview } = api;

/** Reviews posted with the fake API, shown at the top of the sample reviews. Empty with the real API. */
export const postedReviews = (placeId: string) => fake?.postedReviews(placeId) ?? [];

export * from './contract.ts';
