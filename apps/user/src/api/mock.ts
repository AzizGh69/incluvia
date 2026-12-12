import {
  ApiError, ERROR_CODES, type CurrentAccount, type EstablishmentDetails, type FieldError, type Language, type Review,
} from './types.ts';
import {
  AUDIO_MAX_BYTES, COMMENT_MAX, DISPLAY_NAME_MAX, HISTORY_MAX, HISTORY_TEXT_MAX, IMAGE_MAX_BYTES, PASSWORD_MAX,
  PASSWORD_MIN, QUESTION_MAX, REPORT_REASON_MAX, isAcceptedImage, type Api, type Playback,
} from './contract.ts';
import { FAKE_TRANSCRIPTIONS, createFakeAssistant, type ReplyLabels } from './fakeAssistant.ts';

/*
 * FAKE API, for the demo and the tests. The real routes for accounts, places and reviews are built, but the
 * assistant still answers 501 "not_built", so the app keeps this one until they are all built.
 * It answers like the contract's examples and errors (backend/app/errors.py), with the same English
 * messages, which the screens never show. Everything here is made up and lives in this browser tab only.
 */

/**
 * FAKE test words, NOT a bad-word filter. Each one is invented, so that a tester can see a review
 * refused (`bad_words`, D-10). The real filter is Aziz's, in the API: this list must not grow into one.
 */
export const FAKE_BAD_WORDS = ['motinterdit', 'badword', 'kelmamamnou3a', 'كلمةممنوعة'] as const;

/**
 * Fake request limits (CONTEXT.md 8.8): logins and sign-ups per tab, reviews per account, assistant
 * messages and voice requests per tab, each per minute.
 */
export const FAKE_LIMITS = { auth: 10, reviews: 5, assistant: 20, windowMs: 60_000 } as const;

/**
 * FAKE test word: a message containing it gets 503 `ai_unavailable`, so that a tester can see how the
 * chat behaves when Gemini is down. The real API answers 503 by itself.
 */
export const FAKE_OUTAGE_WORD = 'test-panne';

const MESSAGES = {
  [ERROR_CODES.notLoggedIn]: 'Log in to use this route.',
  [ERROR_CODES.invalidCredentials]: 'Wrong email or password.',
  [ERROR_CODES.forbidden]: 'This account cannot use this route.',
  [ERROR_CODES.notFound]: 'No such item.',
  [ERROR_CODES.conflict]: 'An account already uses this email.',
  [ERROR_CODES.fileTooLarge]: 'The file is too large.',
  [ERROR_CODES.invalidInput]: 'Some fields are invalid.',
  [ERROR_CODES.badWords]: 'The comment contains words that are not allowed.',
  [ERROR_CODES.tooManyRequests]: 'Wait before trying again.',
  [ERROR_CODES.aiUnavailable]: 'The AI is not available. The rest of the app still works.',
} as const;

const STATUS = {
  [ERROR_CODES.notLoggedIn]: 401,
  [ERROR_CODES.invalidCredentials]: 401,
  [ERROR_CODES.forbidden]: 403,
  [ERROR_CODES.notFound]: 404,
  [ERROR_CODES.conflict]: 409,
  [ERROR_CODES.fileTooLarge]: 413,
  [ERROR_CODES.invalidInput]: 422,
  [ERROR_CODES.badWords]: 422,
  [ERROR_CODES.tooManyRequests]: 429,
  [ERROR_CODES.aiUnavailable]: 503,
} as const;

const fail = (code: keyof typeof MESSAGES, fields: FieldError[] = []) =>
  new ApiError(STATUS[code], { code, message: MESSAGES[code], fields });

const invalid = (...names: string[]) =>
  fail(ERROR_CODES.invalidInput, names.map((field) => ({ field, message: 'Invalid value.' })));

interface StoredAccount extends CurrentAccount {
  /** SHA-256 of the email and password: even a fake account never keeps a password as written. */
  passwordHash: string;
}

interface FakeDatabase {
  accounts: StoredAccount[];
  /** Token → account id. */
  sessions: Record<string, string>;
}

export interface MockOptions {
  /** Where the fake accounts are kept, so they survive a reload. The app passes sessionStorage. */
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  /** Fake network delay, so the screens show their "sending" state. */
  delayMs?: number;
  now?: () => number;
  /** The places the fake assistant answers from: the sample places. Without them, it knows none. */
  places?: EstablishmentDetails[];
  /** Interface labels (criteria, results) for the fake assistant's reasons and barriers. */
  labels?: (language: 'fr' | 'ar' | 'en') => ReplyLabels;
  /** The language of a reply when the message gives no clue, and of the fake transcription. */
  fallbackLanguage?: () => Language;
  /** Reads a text aloud. The app passes the browser's voice (browserSpeech.ts); tests pass a fake. */
  speech?: (text: string, language: Language) => Playback;
}

export interface MockApi extends Api {
  /** Reviews posted in this tab, newest first, for the establishment page's list. */
  postedReviews(placeId: string): Review[];
}

const STORAGE_KEY = 'dauphine-ey.fake-api';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function hash(email: string, password: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${email}\n${password}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

const containsFakeBadWord = (text: string) => {
  const lower = text.normalize('NFKC').toLowerCase();
  return FAKE_BAD_WORDS.some((word) => lower.includes(word));
};

const publicAccount = ({ passwordHash: _, ...account }: StoredAccount): CurrentAccount => account;

const NO_LABELS: ReplyLabels = { criteria: {}, results: {} };

export function createMockApi({
  storage, delayMs = 0, now = Date.now, places = [], labels = () => NO_LABELS, fallbackLanguage = () => 'fr', speech,
}: MockOptions = {}): MockApi {
  const answer = createFakeAssistant({ places, labels, fallbackLanguage, now });
  const load = (): FakeDatabase => {
    try {
      const saved = storage?.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as FakeDatabase;
    } catch {
      // A damaged copy starts again empty: it only holds fake accounts.
    }
    return { accounts: [], sessions: {} };
  };
  const db = load();
  const save = () => {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(db)); } catch { /* Storage full or blocked: memory only. */ }
  };

  const reviews = new Map<string, Review[]>();
  const calls = new Map<string, number[]>();

  const wait = () => (delayMs > 0 ? new Promise((resolve) => setTimeout(resolve, delayMs)) : Promise.resolve());

  const limit = (key: string, max: number) => {
    const since = now() - FAKE_LIMITS.windowMs;
    const recent = (calls.get(key) ?? []).filter((time) => time > since);
    if (recent.length >= max) throw fail(ERROR_CODES.tooManyRequests);
    calls.set(key, [...recent, now()]);
  };

  const openSession = (account: StoredAccount) => {
    const token = `fake-${crypto.randomUUID()}`;
    db.sessions[token] = account.id;
    save();
    return { access_token: token, token_type: 'bearer' as const, account: publicAccount(account) };
  };

  const accountOf = (token: string) => {
    const id = db.sessions[token];
    const account = id && db.accounts.find((a) => a.id === id);
    if (!account) throw fail(ERROR_CODES.notLoggedIn);
    return account;
  };

  return {
    async signUp(body) {
      await wait();
      limit('auth', FAKE_LIMITS.auth);
      const email = body.email.trim().toLowerCase();
      const name = body.display_name.trim();
      const wrong = [
        !EMAIL.test(email) && 'email',
        (body.password.length < PASSWORD_MIN || body.password.length > PASSWORD_MAX) && 'password',
        (name.length === 0 || name.length > DISPLAY_NAME_MAX) && 'display_name',
        !['user', 'business'].includes(body.role) && 'role',
      ].filter((field): field is string => typeof field === 'string');
      if (wrong.length > 0) throw invalid(...wrong);
      if (db.accounts.some((a) => a.email === email)) throw fail(ERROR_CODES.conflict);

      const account: StoredAccount = {
        id: crypto.randomUUID(), email, display_name: name, role: body.role, language: body.language,
        passwordHash: await hash(email, body.password),
      };
      db.accounts.push(account);
      return openSession(account);
    },

    async logIn(body) {
      await wait();
      limit('auth', FAKE_LIMITS.auth);
      const email = body.email.trim().toLowerCase();
      const account = db.accounts.find((a) => a.email === email);
      // The same answer for an unknown email and a wrong password, so the form does not reveal who has an account.
      if (!account || account.passwordHash !== (await hash(email, body.password))) throw fail(ERROR_CODES.invalidCredentials);
      return openSession(account);
    },

    async getMe(token) {
      await wait();
      return publicAccount(accountOf(token));
    },

    async postReview(token, placeId, { stars, comment, image }) {
      await wait();
      const account = accountOf(token);
      // Only visitor accounts post reviews (`user_only` in backend/app/reviews/routes.py), checked before the form.
      if (account.role !== 'user') throw fail(ERROR_CODES.forbidden);
      limit(`reviews:${account.id}`, FAKE_LIMITS.reviews);
      const text = comment?.trim() || null;
      const wrong = [
        !(Number.isInteger(stars) && stars >= 1 && stars <= 5) && 'stars',
        text !== null && text.length > COMMENT_MAX && 'comment',
        image !== null && !isAcceptedImage(image) && 'image',
      ].filter((field): field is string => typeof field === 'string');
      if (wrong.length > 0) throw invalid(...wrong);
      if (image && image.size > IMAGE_MAX_BYTES) throw fail(ERROR_CODES.fileTooLarge);
      // A review with bad words is not saved (D-10).
      if (text && containsFakeBadWord(text)) {
        throw fail(ERROR_CODES.badWords, [{ field: 'comment', message: 'Contains words that are not allowed.' }]);
      }

      const review: Review = {
        id: crypto.randomUUID(),
        author_name: account.display_name,
        stars,
        comment: text,
        // The real API stores the image without its location and device details; here it stays in the tab.
        image_url: image && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(image) : null,
        created_at: new Date(now()).toISOString(),
      };
      reviews.set(placeId, [review, ...(reviews.get(placeId) ?? [])]);
      return review;
    },

    // Nobody reads the reports of the fake API: it only answers like the real one.
    async reportReview(token, _placeId, _reviewId, reason) {
      await wait();
      const account = accountOf(token);
      if (account.role !== 'user') throw fail(ERROR_CODES.forbidden);
      limit(`reports:${account.id}`, FAKE_LIMITS.reviews);
      if (!reason.trim() || reason.length > REPORT_REASON_MAX) throw invalid('reason');
    },

    // The assistant keeps nothing: no conversation, no position, no need (CONTEXT.md 8.9).
    async askAssistant(question) {
      await wait();
      limit('assistant', FAKE_LIMITS.assistant);
      const text = question.text.trim();
      const wrong = [
        (text.length === 0 || text.length > QUESTION_MAX) && 'text',
        (question.history.length > HISTORY_MAX || question.history.some((m) => m.text.length > HISTORY_TEXT_MAX)) && 'history',
      ].filter((field): field is string => typeof field === 'string');
      if (wrong.length > 0) throw invalid(...wrong);
      if (text.toLowerCase().includes(FAKE_OUTAGE_WORD)) throw fail(ERROR_CODES.aiUnavailable);
      return answer({ ...question, text });
    },

    async transcribe(audio, language) {
      await wait();
      limit('assistant', FAKE_LIMITS.assistant);
      if (audio.size > AUDIO_MAX_BYTES) throw fail(ERROR_CODES.fileTooLarge);
      // The recording is not listened to, nor kept: the fake always "hears" the contract's example.
      const heard = language ?? fallbackLanguage();
      return { text: FAKE_TRANSCRIPTIONS[heard], language: heard };
    },

    async speak(text, language) {
      limit('assistant', FAKE_LIMITS.assistant);
      if (!speech) throw new ApiError(0, { code: ERROR_CODES.noVoice, message: 'No voice on this device.', fields: [] });
      return speech(text, language);
    },

    postedReviews: (placeId) => reviews.get(placeId) ?? [],
  };
}
