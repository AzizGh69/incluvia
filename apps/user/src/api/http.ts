import { ApiError, ERROR_CODES, type CurrentAccount, type ErrorResponse, type Review, type Session } from './types.ts';
import type { Api } from './contract.ts';

/** The real API, at `baseUrl` (for example http://localhost:8000). Each error becomes an ApiError with the API's code. */
export function createHttpApi(baseUrl: string, fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)): Api {
  async function request<T>(path: string, init: RequestInit & { token?: string }): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.token) headers.set('Authorization', `Bearer ${init.token}`);
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl.replace(/\/$/, '')}/api${path}`, { ...init, headers });
    } catch {
      throw new ApiError(0, { code: ERROR_CODES.network, message: 'The API could not be reached.', fields: [] });
    }
    const body: unknown = await response.json().catch(() => null);
    if (response.ok) return body as T;
    const error = body as Partial<ErrorResponse> | null;
    throw new ApiError(response.status, {
      code: typeof error?.code === 'string' ? error.code : 'http_error',
      message: typeof error?.message === 'string' ? error.message : response.statusText,
      fields: Array.isArray(error?.fields) ? error.fields : [],
    });
  }

  const json = (body: unknown): RequestInit => ({
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  return {
    signUp: (body) => request<Session>('/auth/signup', json(body)),
    logIn: (body) => request<Session>('/auth/login', json(body)),
    getMe: (token) => request<CurrentAccount>('/auth/me', { token }),
    postReview(token, placeId, { stars, comment, image }) {
      // Sent as a form, because of the image (Body_post_review).
      const form = new FormData();
      form.set('stars', String(stars));
      if (comment?.trim()) form.set('comment', comment.trim());
      if (image) form.set('image', image);
      return request<Review>(`/establishments/${encodeURIComponent(placeId)}/reviews`, { method: 'POST', body: form, token });
    },
  };
}
