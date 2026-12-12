import { z } from 'zod';
import { config } from '../config';
import { isOnline } from '../offline/connectivity';

export type ErrorKind = 'network' | 'invalid_response' | 'not_available' | 'http';

export class ApiError extends Error {
  readonly kind: ErrorKind;
  readonly status: number;
  readonly code: string;
  constructor(kind: ErrorKind, status = 0, code: string = kind, message: string = code) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

const errorBody = z.object({ code: z.string(), message: z.string() });

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export function setToken(value: string | null) {
  token = value;
}

/** Called when a login is no longer accepted. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** This route is a proposal that the backend may not have. */
  proposed?: boolean;
}

/** Sends a request. Every refusal of the server becomes an ApiError. */
async function send(path: string, options: RequestOptions): Promise<Response> {
  if (options.proposed && !config.associationApi) throw new ApiError('not_available');
  if (!isOnline()) throw new ApiError('network');

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) if (value !== undefined) query.set(key, String(value));
  const url = `${config.apiUrl}${path}${query.size ? `?${query}` : ''}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('network');
  }

  if (!response.ok) {
    const error = errorBody.safeParse(await response.json().catch(() => undefined));
    const code = error.success ? error.data.code : 'http_error';
    if (response.status === 401 && code !== 'invalid_credentials') onUnauthorized();
    throw new ApiError('http', response.status, code, error.success ? error.data.message : response.statusText);
  }
  return response;
}

/** Calls the API and checks the answer. Nothing unchecked goes further than this function. */
export async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  options: RequestOptions = {},
): Promise<z.output<T>> {
  const response = await send(path, options);
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    // Only where it is wrong: the values may be private.
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    console.error(`Unexpected answer from ${path}`, issues);
    throw new ApiError('invalid_response');
  }
  return parsed.data;
}

/** An image that needs the login token. */
export async function requestImage(path: string): Promise<Blob> {
  const response = await send(path, {});
  const image = await response.blob().catch(() => {
    throw new ApiError('network');
  });
  if (!response.headers.get('Content-Type')?.startsWith('image/jpeg')) throw new ApiError('invalid_response');
  return image;
}

const messages: Record<string, string> = {
  network: 'Pas de connexion au serveur. Vérifiez votre connexion, puis réessayez.',
  invalid_response: 'Le serveur a envoyé une réponse que l’application ne peut pas lire.',
  not_available: 'Le serveur ne propose pas encore cette fonction. Elle est visible en mode démonstration.',
  not_built: 'Le serveur ne propose pas encore cette fonction.',
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  not_logged_in: 'Votre connexion a expiré. Connectez-vous de nouveau.',
  forbidden: 'Votre compte n’a pas le droit de faire cela.',
  not_found: 'Cet élément n’existe pas, ou vous n’y avez pas accès.',
  conflict: 'L’état actuel ne permet pas cette action. Actualisez la page pour voir les derniers changements.',
  invalid_input: 'Certaines informations ne sont pas valides.',
  too_many_requests: 'Trop de tentatives. Patientez avant de réessayer.',
  images_unavailable: 'Les images sont indisponibles pour le moment.',
  ai_unavailable: 'L’assistant IA est indisponible. Vous pouvez continuer à la main.',
};

/** A sentence for the person using the screen. */
export function errorText(error: unknown): string {
  return (error instanceof ApiError && messages[error.code]) || 'Une erreur est survenue. Réessayez.';
}
