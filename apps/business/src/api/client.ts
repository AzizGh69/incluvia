/*
  What the business space uses to talk to the backend.
  With VITE_API_URL it is the real API (httpApi.ts). Without it, the fake one (fakeApi.ts).
*/
import * as fakeApi from './fakeApi';
import { createHttpApi } from './httpApi';

export { ApiError } from './errors';

const API_URL: string = import.meta.env.VITE_API_URL ?? '';

/** True when the app runs on the fake data. Pages use it to show "Sample data". */
export const IS_FAKE_API = API_URL === '';

export const {
  setAccessToken,
  signUp,
  logIn,
  getCurrentAccount,
  listEstablishments,
  getEstablishment,
  sendOpeningRequest,
  sendUpdateRequest,
  listRequests,
  getRequest,
  getReport,
  listReviews,
  listPromoCodes,
  createPromoCode,
} = IS_FAKE_API ? fakeApi : createHttpApi(API_URL);
