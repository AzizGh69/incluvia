import type { CurrentAccount, LogIn, Review, Session, SignUp } from './types.ts';

/*
 * What the screens may ask the API about accounts and reviews: the routes of Aziz's contract
 * (backend/openapi.json). The fake API (mock.ts) and the real one (http.ts) both follow it, so the
 * screens do not change when the switch in index.ts moves to the real API.
 */

/** The review form, before it is sent as multipart/form-data (Body_post_review). */
export interface ReviewInput {
  stars: number;
  comment: string | null;
  image: File | null;
}

export interface Api {
  /** POST /api/auth/signup. 409 `conflict` when the email is already used. */
  signUp(body: SignUp): Promise<Session>;
  /** POST /api/auth/login. 401 `not_logged_in` when the email or the password is wrong. */
  logIn(body: LogIn): Promise<Session>;
  /** GET /api/auth/me. 401 when the token is no longer valid. */
  getMe(token: string): Promise<CurrentAccount>;
  /** POST /api/establishments/{id}/reviews. 422 `bad_words` when the comment must be edited (D-10). */
  postReview(token: string, placeId: string, review: ReviewInput): Promise<Review>;
}

/** Limits of the contract (SignUp, Body_post_review). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const DISPLAY_NAME_MAX = 120;
export const COMMENT_MAX = 2000;

/**
 * *Proposed*: the contract does not set an image limit yet; the API answers 413 above its own.
 * The form checks the same limit first, so a person knows before sending.
 */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const isAcceptedImage = (file: File) => (IMAGE_TYPES as readonly string[]).includes(file.type);
