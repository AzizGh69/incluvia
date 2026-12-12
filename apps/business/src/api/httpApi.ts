/*
  The real API. One function per backend route used by the business space, with the same names and
  answers as fakeApi.ts: client.ts chooses between the two.
*/
import { ApiError } from './errors';
import type * as fakeApi from './fakeApi';
import type { ErrorCode, FieldError, Page, Review } from './types';

/** The most items the API gives at once. */
const PAGE_SIZE = 100;

export function createHttpApi(
  baseUrl: string,
  fetchFn: typeof fetch = globalThis.fetch.bind(globalThis),
): typeof fakeApi {
  const server = baseUrl.replace(/\/$/, '');
  let accessToken: string | null = null;

  async function request<T>(path: string, body?: unknown): Promise<T> {
    const headers = new Headers();
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    let response: Response;
    try {
      response = await fetchFn(`${server}/api${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'network', 'The API could not be reached.');
    }
    const answer: unknown = await response.json().catch(() => null);
    if (response.ok) return answer as T;
    const error = answer as { code?: ErrorCode; message?: string; fields?: FieldError[] } | null;
    throw new ApiError(
      response.status,
      error?.code ?? 'http_error',
      error?.message ?? response.statusText,
      error?.fields ?? [],
    );
  }

  /** Every page of a list: the pages of this app show all the items at once. */
  async function all<T>(path: string): Promise<Page<T>> {
    const items: T[] = [];
    for (;;) {
      const separator = path.includes('?') ? '&' : '?';
      const page = await request<Page<T>>(`${path}${separator}limit=${PAGE_SIZE}&offset=${items.length}`);
      items.push(...page.items);
      if (page.items.length === 0 || items.length >= page.total) return { items, total: items.length };
    }
  }

  const place = (id: string) => `/business/establishments/${encodeURIComponent(id)}`;

  return {
    setAccessToken(token) {
      accessToken = token;
    },
    signUp: (body) => request('/auth/signup', body),
    logIn: (body) => request('/auth/login', body),
    getCurrentAccount: () => request('/auth/me'),
    listEstablishments: () => request('/business/establishments'),
    getEstablishment: (id) => request(place(id)),
    sendOpeningRequest: (body) => request('/business/opening-requests', body),
    sendUpdateRequest: (id, body) => request(`${place(id)}/update-requests`, body),
    listRequests: (id) => all(`/business/requests${id ? `?establishment_id=${encodeURIComponent(id)}` : ''}`),
    getRequest: (id) => request(`/business/requests/${encodeURIComponent(id)}`),
    getReport: (id) => request(`${place(id)}/report`),
    async listReviews(id) {
      const page = await all<Review>(`${place(id)}/reviews`);
      // The API gives the address of an image as a path on its own server.
      return { ...page, items: page.items.map((r) => ({ ...r, image_url: r.image_url && `${server}${r.image_url}` })) };
    },
    listPromoCodes: (id) => request(`${place(id)}/promo-codes`),
    createPromoCode: (id, body) => request(`${place(id)}/promo-codes`, body),
  };
}
