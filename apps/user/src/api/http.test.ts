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

  it('searches the places of the visible area, with its four edges and the contract\'s limit', async () => {
    const seen: URL[] = [];
    const api = createHttpApi('http://api.test', async (input) => {
      seen.push(new URL(String(input)));
      return new Response('[]');
    });
    await api.getEstablishments({ west: 10.1, south: 36.7, east: 10.3, north: 36.9 });
    await api.getEstablishments(null);
    assert.equal(seen[0]!.pathname, '/api/establishments');
    assert.deepEqual(Object.fromEntries(seen[0]!.searchParams), { limit: '500', west: '10.1', south: '36.7', east: '10.3', north: '36.9' });
    assert.deepEqual(Object.fromEntries(seen[1]!.searchParams), { limit: '500' });
  });

  it('passes the signal on, and a cancelled search is not reported as a network error', async () => {
    const controller = new AbortController();
    let signal: AbortSignal | null | undefined;
    const api = createHttpApi('http://api.test', (_input, init) => {
      signal = init?.signal;
      return new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))));
    });
    const search = api.getEstablishments({ west: 10, south: 36, east: 11, north: 37 }, controller.signal);
    controller.abort();
    assert.equal(signal, controller.signal);
    await assert.rejects(search, (error) => !(error instanceof ApiError) && (error as Error).name === 'AbortError');
  });

  it('keeps the code of a 501 and of an answer without the contract\'s body (a proxy\'s 502)', async () => {
    const answers = [
      new Response(JSON.stringify({ code: 'not_built', message: 'x', fields: [] }), { status: 501 }),
      new Response('<html>Bad gateway</html>', { status: 502, statusText: 'Bad Gateway' }),
    ];
    const api = createHttpApi('http://api.test', async () => answers.shift()!);
    await assert.rejects(api.askAssistant({ text: 'x', history: [] }), (error) => error instanceof ApiError && error.status === 501 && error.code === 'not_built');
    await assert.rejects(api.getEstablishment('p'), (error) => error instanceof ApiError && error.status === 502 && error.code === 'http_error');
  });
});
