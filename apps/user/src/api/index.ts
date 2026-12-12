import { userResources } from '@dauphine-ey/i18n/user';
import samplePlaces from '../data/sample-establishments.json';
import { browserCanSpeak, speakWithBrowser } from './browserSpeech.ts';
import type { Api, PlacesApi } from './contract.ts';
import { createHttpApi } from './http.ts';
import { createMockApi } from './mock.ts';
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

const fake = apiUrl ? null : createMockApi({
  storage: sessionStorage,
  delayMs: 500,
  places: samplePlaces as EstablishmentDetails[],
  labels: (language) => userResources[language].criteriaSection,
  fallbackLanguage: interfaceLanguage,
  speech: speakWithBrowser,
});

export const usingFakeApi = fake !== null;
// The API has no voice yet (Q-18): answers are read by the voices of the device, which is free and sends nothing.
const real = apiUrl ? { ...createHttpApi(apiUrl), speak: async (...input: Parameters<typeof speakWithBrowser>) => speakWithBrowser(...input) } : null;
export const api: Api = fake ?? real!;
/** Null with the fake API: the places then come from the sample files (data/establishments.ts). */
export const placesApi: PlacesApi | null = real;
export const { signUp, logIn, getMe, postReview, askAssistant, transcribe, speak } = api;
export const reportReview: Api['reportReview'] = (...input) => api.reportReview(...input);

/** Reviews posted with the fake API, shown at the top of the sample reviews. Empty with the real API. */
export const postedReviews = (placeId: string) => fake?.postedReviews(placeId) ?? [];

/** Whether replies can be read aloud, with the voices of the device. */
export const canReadAloud = browserCanSpeak;

export * from './contract.ts';
