/*
  One function per backend route used by the business space.
  For now each one answers from the fake data (fakeData.ts) after a short delay,
  with the same shapes and error codes as the API contract.
  Later, each function body becomes a call to the real route named above it:
  the pages that use these functions do not change.
*/
import { fakeDb } from './fakeData';
import type {
  BusinessEstablishment,
  BusinessReport,
  BusinessRequest,
  CurrentAccount,
  ErrorCode,
  FieldError,
  LogIn,
  NewPromoCode,
  OpeningRequest,
  Page,
  PromoCode,
  Review,
  Session,
  SignUp,
  UpdateRequest,
} from './types';

/** True while the functions below answer from the fake data. Pages use it to show "Sample data". */
export const IS_FAKE_API = true;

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

// --- Session ------------------------------------------------------------------

let accessToken: string | null = null;

/** Called after logging in or out. The real API expects it as "Authorization: Bearer <token>". */
export function setAccessToken(token: string | null) {
  accessToken = token;
}

// --- Fake server helpers ------------------------------------------------------

const FAKE_DELAY_MS = 300;

/** Waits like a network call, then runs `answer`. Returns a copy, so pages cannot change the fake data by mistake. */
async function fake<T>(answer: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, FAKE_DELAY_MS));
  return structuredClone(answer());
}

function sessionFor(account: CurrentAccount): Session {
  return { access_token: `fake-token:${account.id}`, token_type: 'bearer', account };
}

/** The logged-in business account, or a 401 / 403 error like the API. */
function currentBusiness(): CurrentAccount {
  const account = fakeDb.accounts.find((a) => accessToken === `fake-token:${a.id}`);
  if (!account) throw new ApiError(401, 'not_logged_in', 'Log in to use this route.');
  if (account.role !== 'business') throw new ApiError(403, 'forbidden', 'This route is for business accounts.');
  return account;
}

/** One of the logged-in account's establishments, or a 404 (the API never reveals other accounts' data). */
function ownEstablishment(establishmentId: string): BusinessEstablishment {
  const account = currentBusiness();
  const establishment = fakeDb.establishments.find((e) => e.id === establishmentId);
  if (!establishment || fakeDb.owners[establishmentId] !== account.id) {
    throw new ApiError(404, 'not_found', 'This establishment does not exist.');
  }
  return establishment;
}

function ownRequests(): BusinessRequest[] {
  const account = currentBusiness();
  return fakeDb.requests.filter((r) => fakeDb.owners[r.establishment.id] === account.id);
}

const today = () => new Date().toISOString().slice(0, 10);

// --- Login ----------------------------------------------------------------------

/** POST /api/auth/signup */
export function signUp(body: SignUp): Promise<Session> {
  return fake(() => {
    if (fakeDb.accounts.some((a) => a.email.toLowerCase() === body.email.toLowerCase())) {
      throw new ApiError(409, 'conflict', 'This email is already used.');
    }
    const account: CurrentAccount = {
      id: crypto.randomUUID(),
      email: body.email,
      display_name: body.display_name,
      role: body.role,
      language: body.language ?? 'fr',
    };
    fakeDb.accounts.push(account);
    return sessionFor(account);
  });
}

/** POST /api/auth/login. The fake accepts a known email with any password of 8 characters or more. */
export function logIn(body: LogIn): Promise<Session> {
  return fake(() => {
    const account = fakeDb.accounts.find((a) => a.email.toLowerCase() === body.email.toLowerCase());
    if (!account || body.password.length < 8) {
      throw new ApiError(401, 'not_logged_in', 'Wrong email or password.');
    }
    return sessionFor(account);
  });
}

/** GET /api/auth/me */
export function getCurrentAccount(): Promise<CurrentAccount> {
  return fake(() => currentBusiness());
}

// --- Establishments -------------------------------------------------------------

/** GET /api/business/establishments. One account can own several establishments. */
export function listEstablishments(): Promise<BusinessEstablishment[]> {
  return fake(() => {
    const account = currentBusiness();
    return fakeDb.establishments.filter((e) => fakeDb.owners[e.id] === account.id);
  });
}

/** GET /api/business/establishments/{establishment_id} */
export function getEstablishment(establishmentId: string): Promise<BusinessEstablishment> {
  return fake(() => ownEstablishment(establishmentId));
}

// --- Requests -------------------------------------------------------------------

/** POST /api/business/opening-requests. Creates the establishment, hidden from the map, and its request. */
export function sendOpeningRequest(body: OpeningRequest): Promise<BusinessRequest> {
  return fake(() => {
    const account = currentBusiness();
    const establishment: BusinessEstablishment = {
      id: crypto.randomUUID(),
      ...body.establishment,
      description: body.establishment.description ?? null,
      phone: body.establishment.phone ?? null,
      visible_on_map: false,
      scores: null,
    };
    fakeDb.establishments.push(establishment);
    fakeDb.owners[establishment.id] = account.id;
    const request: BusinessRequest = {
      id: crypto.randomUUID(),
      establishment: { id: establishment.id, name: establishment.name, category: establishment.category, city: establishment.city },
      type: 'opening',
      status: 'pending',
      message: body.message ?? null,
      rejection_reason: null,
      sent_on: today(),
      published_on: null,
    };
    fakeDb.requests.unshift(request);
    return request;
  });
}

/** POST /api/business/establishments/{establishment_id}/update-requests. 409 while another request is pending. */
export function sendUpdateRequest(establishmentId: string, body: UpdateRequest): Promise<BusinessRequest> {
  return fake(() => {
    const establishment = ownEstablishment(establishmentId);
    if (fakeDb.requests.some((r) => r.establishment.id === establishmentId && r.status === 'pending')) {
      throw new ApiError(409, 'conflict', 'Another request is pending.');
    }
    const request: BusinessRequest = {
      id: crypto.randomUUID(),
      establishment: { id: establishment.id, name: establishment.name, category: establishment.category, city: establishment.city },
      type: 'update',
      status: 'pending',
      message: body.services_added,
      rejection_reason: null,
      sent_on: today(),
      published_on: null,
    };
    fakeDb.requests.unshift(request);
    return request;
  });
}

/** GET /api/business/requests. Newest first. */
export function listRequests(establishmentId?: string): Promise<Page<BusinessRequest>> {
  return fake(() => {
    const items = ownRequests().filter((r) => !establishmentId || r.establishment.id === establishmentId);
    return { items, total: items.length };
  });
}

/** GET /api/business/requests/{request_id} */
export function getRequest(requestId: string): Promise<BusinessRequest> {
  return fake(() => {
    const request = ownRequests().find((r) => r.id === requestId);
    if (!request) throw new ApiError(404, 'not_found', 'This request does not exist.');
    return request;
  });
}

// --- Report, reviews, promo codes -----------------------------------------------

/** GET /api/business/establishments/{establishment_id}/report. 404 before the first publication. */
export function getReport(establishmentId: string): Promise<BusinessReport> {
  return fake(() => {
    ownEstablishment(establishmentId);
    const report = fakeDb.reports[establishmentId];
    if (!report) throw new ApiError(404, 'not_found', 'No report is published yet.');
    return report;
  });
}

/** GET /api/business/establishments/{establishment_id}/reviews. Newest first. */
export function listReviews(establishmentId: string): Promise<Page<Review>> {
  return fake(() => {
    ownEstablishment(establishmentId);
    const items = fakeDb.reviews[establishmentId] ?? [];
    return { items, total: items.length };
  });
}

/** GET /api/business/establishments/{establishment_id}/promo-codes. Expired codes included. */
export function listPromoCodes(establishmentId: string): Promise<PromoCode[]> {
  return fake(() => {
    ownEstablishment(establishmentId);
    return fakeDb.promoCodes[establishmentId] ?? [];
  });
}

/** POST /api/business/establishments/{establishment_id}/promo-codes. 409 if the code already exists. */
export function createPromoCode(establishmentId: string, body: NewPromoCode): Promise<PromoCode> {
  return fake(() => {
    ownEstablishment(establishmentId);
    const codes = (fakeDb.promoCodes[establishmentId] ??= []);
    if (codes.some((c) => c.code.toUpperCase() === body.code.toUpperCase())) {
      throw new ApiError(409, 'conflict', 'This code already exists.');
    }
    const promoCode: PromoCode = { id: crypto.randomUUID(), ...body };
    codes.unshift(promoCode);
    return promoCode;
  });
}
