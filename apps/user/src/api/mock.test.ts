import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { createMockApi, FAKE_BAD_WORDS, FAKE_LIMITS } from './mock.ts';
import { ApiError } from './types.ts';

const account = { email: 'amal@example.tn', password: 'un-long-mot-de-passe', display_name: 'Amal', role: 'user', language: 'ar' } as const;

/** Runs `call` and returns the ApiError it throws, checking the contract's error format. */
async function errorOf(call: () => Promise<unknown>) {
  try {
    await call();
  } catch (error) {
    assert.ok(error instanceof ApiError, 'an ApiError');
    assert.equal(typeof error.message, 'string');
    assert.ok(Array.isArray(error.fields));
    return error;
  }
  assert.fail('the call should have failed');
}

const image = (type: string, bytes: number) => new File([new Uint8Array(bytes)], 'photo', { type });

describe('fake API: accounts', () => {
  it('signs up, then gives the account back with the token', async () => {
    const api = createMockApi();
    const session = await api.signUp(account);
    assert.equal(session.token_type, 'bearer');
    assert.deepEqual(
      { ...session.account, id: undefined },
      { id: undefined, email: 'amal@example.tn', display_name: 'Amal', role: 'user', language: 'ar' },
    );
    assert.deepEqual(await api.getMe(session.access_token), session.account);
  });

  it('answers 409 conflict when the email is already used, whatever its case', async () => {
    const api = createMockApi();
    await api.signUp(account);
    const error = await errorOf(() => api.signUp({ ...account, email: ' AMAL@example.tn ' }));
    assert.equal(error.status, 409);
    assert.equal(error.code, 'conflict');
  });

  it('answers 401 invalid_credentials for a wrong password, and the same for an unknown email', async () => {
    const api = createMockApi();
    await api.signUp(account);
    const wrong = await errorOf(() => api.logIn({ email: account.email, password: 'pas-le-bon-mot' }));
    const unknown = await errorOf(() => api.logIn({ email: 'personne@example.tn', password: account.password }));
    for (const error of [wrong, unknown]) {
      assert.equal(error.status, 401);
      assert.equal(error.code, 'invalid_credentials');
      assert.equal(error.message, 'Wrong email or password.'); // backend/app/accounts/routes.py
    }
    assert.deepEqual(wrong.fields, unknown.fields);
    const session = await api.logIn({ email: account.email, password: account.password });
    assert.equal(session.account.display_name, 'Amal');
  });

  it('answers 422 with the invalid fields, such as a password under 8 characters', async () => {
    const error = await errorOf(() => createMockApi().signUp({ ...account, password: 'court', display_name: ' ' }));
    assert.equal(error.status, 422);
    assert.equal(error.code, 'invalid_input');
    assert.deepEqual(error.fields.map((f) => f.field), ['password', 'display_name']);
  });

  it('keeps the accounts in the storage it is given, never the password as written', async () => {
    const saved = new Map<string, string>();
    const storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) };
    const { access_token } = await createMockApi({ storage }).signUp(account);
    assert.ok(![...saved.values()].some((v) => v.includes(account.password)));
    // A new instance, as after a reload, still knows the account and the session.
    const again = createMockApi({ storage });
    assert.equal((await again.getMe(access_token)).email, account.email);
    await again.logIn({ email: account.email, password: account.password });
  });

  it('answers 401 for an unknown token', async () => {
    const error = await errorOf(() => createMockApi().getMe('fake-unknown'));
    assert.equal(error.status, 401);
  });

  it('answers 429 after too many tries', async () => {
    const api = createMockApi();
    for (let i = 0; i < FAKE_LIMITS.auth; i++) await errorOf(() => api.logIn({ email: 'x@example.tn', password: 'x' }));
    const error = await errorOf(() => api.logIn({ email: 'x@example.tn', password: 'x' }));
    assert.equal(error.status, 429);
    assert.equal(error.code, 'too_many_requests');
  });
});

describe('fake API: reviews', () => {
  const place = '20000000-0000-4000-8000-100000000002';
  const loggedIn = async () => {
    const api = createMockApi();
    const { access_token } = await api.signUp(account);
    return { api, token: access_token };
  };

  it('posts a review, which comes first in the list', async () => {
    const { api, token } = await loggedIn();
    await api.postReview(token, place, { stars: 3, comment: 'Premier', image: null });
    const review = await api.postReview(token, place, { stars: 5, comment: '  Entrée facile.  ', image: null });
    assert.equal(review.author_name, 'Amal');
    assert.equal(review.comment, 'Entrée facile.');
    assert.deepEqual(api.postedReviews(place).map((r) => r.stars), [5, 3]);
  });

  it('refuses a fake bad word with 422 bad_words on the comment, and saves nothing', async () => {
    const { api, token } = await loggedIn();
    for (const word of FAKE_BAD_WORDS) {
      const error = await errorOf(() => api.postReview(token, place, { stars: 4, comment: `Très bien, ${word.toUpperCase()} !`, image: null }));
      assert.equal(error.status, 422);
      assert.equal(error.code, 'bad_words');
      assert.deepEqual(error.fields.map((f) => f.field), ['comment']);
    }
    assert.equal(api.postedReviews(place).length, 0);
  });

  it('answers 403 forbidden to a business account, before checking the review, and saves nothing', async () => {
    const api = createMockApi();
    const business = await api.signUp({ ...account, email: 'cafe@example.tn', role: 'business' });
    const error = await errorOf(() => api.postReview(business.access_token, place, { stars: 0, comment: null, image: null }));
    assert.deepEqual([error.status, error.code, error.fields], [403, 'forbidden', []]);
    assert.equal(api.postedReviews(place).length, 0);
  });

  it('answers 401 without a valid token', async () => {
    const error = await errorOf(() => createMockApi().postReview('', place, { stars: 4, comment: null, image: null }));
    assert.equal(error.status, 401);
    assert.equal(error.code, 'not_logged_in');
  });

  it('answers 413 for an image over the limit and 422 for a file that is not an image', async () => {
    const { api, token } = await loggedIn();
    const large = await errorOf(() => api.postReview(token, place, { stars: 4, comment: null, image: image('image/png', 10 * 1024 * 1024 + 1) }));
    assert.equal(large.status, 413);
    assert.equal(large.code, 'file_too_large');
    const pdf = await errorOf(() => api.postReview(token, place, { stars: 4, comment: null, image: image('application/pdf', 10) }));
    assert.deepEqual([pdf.status, pdf.code, pdf.fields[0]?.field], [422, 'invalid_input', 'image']);
  });

  it('answers 422 for stars outside 1 to 5 and a comment over 2000 characters', async () => {
    const { api, token } = await loggedIn();
    const error = await errorOf(() => api.postReview(token, place, { stars: 0, comment: 'a'.repeat(2001), image: null }));
    assert.deepEqual(error.fields.map((f) => f.field), ['stars', 'comment']);
  });

  it('answers 429 after too many reviews', async () => {
    const { api, token } = await loggedIn();
    for (let i = 0; i < FAKE_LIMITS.reviews; i++) await api.postReview(token, place, { stars: 4, comment: null, image: null });
    const error = await errorOf(() => api.postReview(token, place, { stars: 4, comment: null, image: null }));
    assert.equal(error.status, 429);
  });
});
