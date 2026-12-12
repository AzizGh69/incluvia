import type {
  AssistantAnswer, AssistantQuestion, CurrentAccount, EstablishmentDetails, Language, LogIn, MapEstablishment, Paging, Review,
  ReviewPage, Session, SignUp, Transcription,
} from './types.ts';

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
  /** POST /api/auth/login. 401 `invalid_credentials` when the email or the password is wrong. */
  logIn(body: LogIn): Promise<Session>;
  /** GET /api/auth/me. 401 when the token is no longer valid. */
  getMe(token: string): Promise<CurrentAccount>;
  /** POST /api/establishments/{id}/reviews. 422 `bad_words` when the comment must be edited (D-10). */
  postReview(token: string, placeId: string, review: ReviewInput): Promise<Review>;
  /** POST /api/establishments/{id}/reviews/{review_id}/reports (D-34). A second report of the same review changes nothing. */
  reportReview(token: string, placeId: string, reviewId: string, reason: string): Promise<void>;
  /**
   * POST /api/assistant/messages: the answer, the map actions to run in order, and the places behind it.
   * Open to everyone. 429 `too_many_requests`, 503 `ai_unavailable`. The server keeps no conversation.
   */
  askAssistant(question: AssistantQuestion): Promise<AssistantAnswer>;
  /** POST /api/assistant/transcriptions: a short recording to text, which the person can correct. 413, 429, 503. */
  transcribe(audio: Blob, language?: Language | null): Promise<Transcription>;
  /** POST /api/assistant/speech: reads a text aloud. 429, 503. */
  speak(text: string, language: Language): Promise<Playback>;
}

/** The visible part of the map, in degrees (the four edges of GET /api/establishments). */
export interface Area {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** The contract's most places for one search (MapSearch.limit). */
export const SEARCH_LIMIT = 500;

/** Reading the places, with the real API. With the fake one, data/establishments.ts reads the sample files. */
export interface PlacesApi {
  /** GET /api/establishments: the places in `area`, or every place with null. `signal` cancels a search no longer needed. */
  getEstablishments(area: Area | null, signal?: AbortSignal): Promise<MapEstablishment[]>;
  getEstablishment(id: string): Promise<EstablishmentDetails>;
  getReviews(id: string, paging: Paging): Promise<ReviewPage>;
}

/** A text being read aloud. */
export interface Playback {
  /** Settles when the reading ends or is stopped. */
  finished: Promise<void>;
  stop(): void;
}

/** The contract's limits for the assistant (AssistantQuestion, HistoryMessage). */
export const QUESTION_MAX = 2000;
export const HISTORY_MAX = 20;
export const HISTORY_TEXT_MAX = 4000;

/**
 * *Proposed*: the contract does not limit recordings yet; the API answers 413 above its own limit.
 * The microphone stops by itself after this time, so a recording stays small.
 */
export const RECORDING_MAX_SECONDS = 60;
export const AUDIO_MAX_BYTES = 5 * 1024 * 1024;

/** Limits of the contract (SignUp, Body_post_review). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const DISPLAY_NAME_MAX = 120;
export const COMMENT_MAX = 2000;
export const REPORT_REASON_MAX = 500;

/** The API's own limit (backend/app/images/clean.py). The form checks it first, so a person knows before sending. */
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const isAcceptedImage = (file: File) => (IMAGE_TYPES as readonly string[]).includes(file.type);
