import { z } from 'zod';
import { ApiError } from './errors';

/** Address of the backend, without /api. In development, the one of backend/README.md. */
const SERVER: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : '');

const errorBody = z.object({ code: z.string(), fields: z.array(z.object({ field: z.string() })).default([]) });

let token: string | null = null;
let onUnauthorized: () => void = () => {};
export function setToken(value: string | null) {
  token = value;
}
/** Called when a login is no longer accepted. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

/** The API gives image addresses as paths. */
export const imageAddress = (path: string) => `${SERVER}${path}`;

async function send(path: string, body?: FormData | object): Promise<Response> {
  const form = body instanceof FormData;
  const headers: Record<string, string> = {};
  // The browser writes the type of a form itself.
  if (body && !form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(`${SERVER}/api${path}`, {
      method: body ? 'POST' : 'GET', headers, body: form ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('network');
  }
  if (!response.ok) {
    const { data } = errorBody.safeParse(await response.json().catch(() => undefined));
    if (response.status === 401 && data?.code !== 'invalid_credentials') onUnauthorized();
    throw new ApiError(data?.code ?? 'http_error', data?.fields.map((item) => item.field));
  }
  return response;
}

/** Calls the API and checks the answer. */
export async function request<T extends z.ZodType>(path: string, schema: T, body?: FormData | object): Promise<z.output<T>> {
  const response = await send(path, body);
  const parsed = schema.safeParse(await response.json().catch(() => undefined));
  if (parsed.success) return parsed.data;
  // Only where it is wrong: the values may be private.
  console.error('Unexpected answer', parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`));
  throw new ApiError('invalid_response');
}

/** For the routes that answer nothing. */
export async function requestEmpty(path: string, body: object): Promise<void> {
  await send(path, body);
}
