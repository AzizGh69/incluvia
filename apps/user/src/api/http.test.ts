import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { createHttpApi } from './http.ts';
import { ApiError } from './types.ts';

describe('real API client', () => {
  it('turns an error answer into an ApiError with its code and fields', async () => {
    const body = { code: 'bad_words', message: 'The comment contains words that are not allowed.', fields: [{ field: 'comment', message: 'x' }] };
    const api = createHttpApi('http://api.test/', async () => new Response(JSON.stringify(body), { status: 422 }));
    await assert.rejects(api.postReview('t', 'p', { stars: 4, comment: 'x', image: null }), (error) => {
      assert.ok(error instanceof ApiError);
      assert.deepEqual([error.status, error.code, error.fields[0].field], [422, 'bad_words', 'comment']);
      return true;
    });
  });

  it('turns a failed connection into the code network_error', async () => {
    const api = createHttpApi('http://api.test', async () => { throw new TypeError('Failed to fetch'); });
    await assert.rejects(api.logIn({ email: 'a@b.tn', password: 'x' }), (error) => error instanceof ApiError && error.code === 'network_error');
  });

  it('reads places and reviews, with the full address of each image', async () => {
    const seen: string[] = [];
    const api = createHttpApi('http://api.test/', async (input) => {
      seen.push(String(input));
      return new Response(JSON.stringify({ items: [{ id: '1', image_url: '/api/review-images/a.jpg' }, { id: '2', image_url: null }], total: 2 }));
    });
    const page = await api.getReviews('p', { limit: 5, offset: 10 });
    assert.deepEqual(page.items.map((item) => item.image_url), ['http://api.test/api/review-images/a.jpg', null]);
    assert.deepEqual(seen, ['http://api.test/api/establishments/p/reviews?limit=5&offset=10']);
  });

  it('sends a report, which has an empty answer', async () => {
    let seen: Request | undefined;
    const api = createHttpApi('http://api.test', async (input, init) => {
      seen = new Request(input, init);
      return new Response(null, { status: 204 });
    });
    await api.reportReview('abc', 'p', 'r', 'Publicité');
    assert.equal(seen?.url, 'http://api.test/api/establishments/p/reviews/r/reports');
    assert.equal(seen?.headers.get('Authorization'), 'Bearer abc');
    assert.deepEqual(await seen!.json(), { reason: 'Publicité' });
  });

  it('sends the token and the review as a form', async () => {
    let seen: Request | undefined;
    const api = createHttpApi('http://api.test', async (input, init) => {
      seen = new Request(input, init);
      return new Response(JSON.stringify({ id: '1' }), { status: 201 });
    });
    await api.postReview('abc', 'place/1', { stars: 5, comment: ' ', image: null });
    assert.equal(seen?.url, 'http://api.test/api/establishments/place%2F1/reviews');
    assert.equal(seen?.headers.get('Authorization'), 'Bearer abc');
    const form = await seen!.formData();
    assert.deepEqual([form.get('stars'), form.has('comment')], ['5', false]);
  });
});
