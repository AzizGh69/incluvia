import {
  ApiError, ERROR_CODES, type AssistantAnswer, type CurrentAccount, type ErrorResponse, type EstablishmentDetails,
  type MapEstablishment, type Review, type ReviewPage, type Session, type Transcription,
} from './types.ts';
import { SEARCH_LIMIT, type Api, type PlacesApi } from './contract.ts';

/** The real API, at `baseUrl` (for example http://localhost:8000). Each error becomes an ApiError with the API's code. */
export function createHttpApi(baseUrl: string, fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)): Api & PlacesApi {
  const server = baseUrl.replace(/\/$/, '');
  async function send(path: string, init: RequestInit & { token?: string }): Promise<Response> {
    const headers = new Headers(init.headers);
    if (init.token) headers.set('Authorization', `Bearer ${init.token}`);
    let response: Response;
    try {
      response = await fetchFn(`${server}/api${path}`, { ...init, headers });
    } catch (error) {
      // A search cancelled by TanStack Query (the map moved on) is not a network error.
      if (init.signal?.aborted) throw error;
      throw new ApiError(0, { code: ERROR_CODES.network, message: 'The API could not be reached.', fields: [] });
    }
    if (response.ok) return response;
    const body: unknown = await response.json().catch(() => null);
    const error = body as Partial<ErrorResponse> | null;
    throw new ApiError(response.status, {
      code: typeof error?.code === 'string' ? error.code : 'http_error',
      message: typeof error?.message === 'string' ? error.message : response.statusText,
      fields: Array.isArray(error?.fields) ? error.fields : [],
    });
  }

  const request = async <T>(path: string, init: RequestInit & { token?: string }): Promise<T> =>
    (await (await send(path, init)).json().catch(() => null)) as T;

  const json = (body: unknown): RequestInit => ({
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  const placePath = (id: string) => `/establishments/${encodeURIComponent(id)}`;
  /** The API gives the address of an image as a path on its own server. */
  const withImageAddress = (review: Review): Review =>
    ({ ...review, image_url: review.image_url && `${server}${review.image_url}` });

  return {
    getEstablishments(area, signal) {
      const search = new URLSearchParams({ limit: String(SEARCH_LIMIT) });
      if (area) for (const edge of ['west', 'south', 'east', 'north'] as const) search.set(edge, String(area[edge]));
      return request<MapEstablishment[]>(`/establishments?${search}`, { signal });
    },
    getEstablishment: (id) => request<EstablishmentDetails>(placePath(id), {}),
    async getReviews(id, { limit, offset }) {
      const page = await request<ReviewPage>(`${placePath(id)}/reviews?limit=${limit}&offset=${offset}`, {});
      return { ...page, items: page.items.map(withImageAddress) };
    },
    signUp: (body) => request<Session>('/auth/signup', json(body)),
    logIn: (body) => request<Session>('/auth/login', json(body)),
    getMe: (token) => request<CurrentAccount>('/auth/me', { token }),
    async postReview(token, placeId, { stars, comment, image }) {
      // Sent as a form, because of the image (Body_post_review).
      const form = new FormData();
      form.set('stars', String(stars));
      if (comment?.trim()) form.set('comment', comment.trim());
      if (image) form.set('image', image);
      return withImageAddress(await request<Review>(`${placePath(placeId)}/reviews`, { method: 'POST', body: form, token }));
    },
    async reportReview(token, placeId, reviewId, reason) {
      await send(`${placePath(placeId)}/reviews/${encodeURIComponent(reviewId)}/reports`, { ...json({ reason }), token });
    },
    askAssistant: (question) => request<AssistantAnswer>('/assistant/messages', json(question)),
    transcribe(audio, language) {
      const form = new FormData();
      form.set('audio', audio, 'recording');
      if (language) form.set('language', language);
      return request<Transcription>('/assistant/transcriptions', { method: 'POST', body: form });
    },
    async speak(text, language) {
      // The API sends audio/mpeg. It is played from memory and dropped when it ends or is stopped.
      const audio = await (await send('/assistant/speech', { ...json({ text, language }), headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' } })).blob();
      const url = URL.createObjectURL(audio);
      const player = new Audio(url);
      const finished = new Promise<void>((resolve) => {
        const done = () => { URL.revokeObjectURL(url); resolve(); };
        player.onended = done;
        player.onerror = done;
        player.onpause = done;
      });
      await player.play();
      return { finished, stop: () => player.pause() };
    },
  };
}
