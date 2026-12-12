import { userResources } from '@dauphine-ey/i18n/user';
import samplePlaces from '../data/sample-establishments.json';
import { browserCanSpeak, speakWithBrowser } from './browserSpeech.ts';
import type { Api, PlacesApi } from './contract.ts';
import { createHttpApi } from './http.ts';
import { markDemoReplies, withDemoFallback } from './demoFallback.ts';
import { demoPlacesFrom } from './demoPlaces.ts';
import { createMockApi } from './mock.ts';
import { refuseWhenOffline } from './offline.ts';
import type { EstablishmentDetails, Language } from './types.ts';

/*
 * The one switch between the fake API and the real one: VITE_API_URL (in apps/user/.env.local).
 * Empty: the fake API of mock.ts. Set, for example to http://localhost:8000: Aziz's API.
 * Screens import from here only, so they do not change.
 */
const apiUrl = import.meta.env.VITE_API_URL?.trim();

/** The interface language, which the fake assistant uses when a message gives no clue of its own. */
const interfaceLanguage = (): Language => {
  const lang = document.documentElement.lang;
  return lang === 'ar' || lang === 'en' ? lang : 'fr';
};

/** The fake API's settings, apart from the places it answers from. */
const fakeOptions = {
  storage: sessionStorage,
  delayMs: 500,
  labels: (language: 'fr' | 'ar' | 'en') => userResources[language].criteriaSection,
  fallbackLanguage: interfaceLanguage,
  speech: speakWithBrowser,
};

const fake = apiUrl ? null : createMockApi({ ...fakeOptions, places: samplePlaces as EstablishmentDetails[] });
const real = apiUrl ? createHttpApi(apiUrl) : null;

/**
 * With the real API, the routes it does not answer yet (501) fall back to a fake API, route by route
 * (demoFallback.ts). That fake assistant answers from the database's places, read only if it is needed.
 */
function demoFor(server: NonNullable<typeof real>): Api {
  const plain = createMockApi(fakeOptions);
  const places = demoPlacesFrom(server);
  let withPlaces: Api | null = null;
  return {
    ...plain,
    askAssistant: async (question) =>
      (withPlaces ??= createMockApi({ ...fakeOptions, places: await places() })).askAssistant(question),
  };
}

// Offline, nothing is sent, with the fake API as with the real one (offline.ts).
export const api: Api = refuseWhenOffline(real ? withDemoFallback(real, () => demoFor(real)) : markDemoReplies(fake!));
/** Null with the fake API: the places then come from the sample files (data/establishments.ts). */
export const placesApi: PlacesApi | null = real;
export const { signUp, logIn, getMe, postReview, askAssistant, transcribe, speak } = api;
export const reportReview: Api['reportReview'] = (...input) => api.reportReview(...input);

/** Reviews posted with the fake API, shown at the top of the sample reviews. Empty with the real API. */
export const postedReviews = (placeId: string) => fake?.postedReviews(placeId) ?? [];

/** Whether replies can be read aloud: the API's audio, or the browser's voices while the fake API reads them (demoFallback.ts). */
export const canReadAloud = () => browserCanSpeak() || (real !== null && typeof Audio !== 'undefined');

export * from './contract.ts';
