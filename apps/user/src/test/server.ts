import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import openapi from '../../../../backend/openapi.json';
import type { Review } from '../api/api';

/* A small fictional server for the tests. Its first answers are the examples of the contract. */

export const API = 'http://api.example/api';
const paths = openapi.paths as Record<string, Record<string, any>>;
export const example = (method: string, path: string, status = '200') =>
  structuredClone(paths[path][method].responses[status].content['application/json'].example);

export const place = example('get', '/api/establishments/{establishment_id}');
const first: Review = example('get', '/api/establishments/{establishment_id}/reviews').items[0];
export const review = (n: number, change: Partial<Review> = {}): Review =>
  ({ ...first, id: `70000000-0000-4000-8000-${String(n).padStart(12, '0')}`, author_name: `Exemple ${n}`, ...change });

export const state = { reviews: [] as Review[], posted: [] as Record<string, unknown>[], reports: [] as unknown[] };
export function reset() {
  state.reviews = [review(1)];
  state.posted = [];
  state.reports = [];
}
reset();

export const refusal = (status: number, code: string, field?: string) =>
  HttpResponse.json({ code, message: code, fields: field ? [{ field, message: 'x' }] : [] }, { status });
const session = (role = 'user') => ({ access_token: 'good', token_type: 'bearer', account: { ...place, id: place.id, display_name: 'Nour', role } });
const isLoggedIn = (request: Request) => request.headers.get('Authorization') === 'Bearer good';

export const server = setupServer(
  http.get(`${API}/establishments`, () => HttpResponse.json([place])),
  http.get(`${API}/establishments/:id`, ({ params }) => (params.id === place.id ? HttpResponse.json(place) : refusal(404, 'not_found'))),
  http.get(`${API}/establishments/:id/reviews`, ({ request }) => {
    const query = new URL(request.url).searchParams;
    const start = Number(query.get('offset'));
    return HttpResponse.json({ items: state.reviews.slice(start, start + Number(query.get('limit'))), total: state.reviews.length });
  }),
  http.post(`${API}/establishments/:id/reviews`, async ({ request }) => {
    if (!isLoggedIn(request)) return refusal(401, 'not_logged_in');
    const form = await request.formData();
    if (String(form.get('comment')).includes('grossier')) return refusal(422, 'bad_words', 'comment');
    state.posted.push({ stars: form.get('stars'), comment: form.get('comment'), image: form.get('image') });
    const saved = review(99, { author_name: 'Nour', stars: Number(form.get('stars')), comment: form.get('comment') as string | null });
    state.reviews.unshift(saved);
    return HttpResponse.json(saved, { status: 201 });
  }),
  http.post(`${API}/establishments/:id/reviews/:review/reports`, async ({ request, params }) => {
    if (!isLoggedIn(request)) return refusal(401, 'not_logged_in');
    state.reports.push({ review: params.review, ...(await request.json() as object) });
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${API}/auth/login`, async ({ request }) => {
    const { email, password } = await request.json() as Record<string, string>;
    if (password !== 'a-long-password') return refusal(401, 'invalid_credentials');
    return HttpResponse.json(session(email.startsWith('cafe') ? 'business' : 'user'));
  }),
  http.post(`${API}/auth/signup`, async ({ request }) => {
    const { email } = await request.json() as Record<string, string>;
    return email.startsWith('used') ? refusal(409, 'conflict') : HttpResponse.json(session(), { status: 201 });
  }),
);
