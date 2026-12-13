// Runs on Cloudflare Pages (incluvia-ai.pages.dev). It holds the keys of the AI providers, as encrypted secrets that
// nobody can read back, and passes the calls of our API on to them. Each computer of the team only has ACCESS_KEY.
// scripts/online.py sends this file and the keys. Nothing that passes here is written down.

const groq = (secret) => ({
  address: 'https://api.groq.com',
  path: /^\/openai\/v1\/chat\/completions$/,
  secret,
  sign: (headers, key) => headers.set('Authorization', `Bearer ${key}`),
});

const gemini = (secret) => ({
  address: 'https://generativelanguage.googleapis.com',
  path: /^\/v1[a-z0-9]*\/(interactions|models\/[\w.-]+:\w+)$/,
  secret,
  sign: (headers, key) => headers.set('x-goog-api-key', key),
});

const PROVIDERS = {
  groq: groq('Groq'),
  // Our API asks these when the key before has no quota left.
  groq2: groq('Groq2'),
  groq3: groq('Groq3'),
  gemini: gemini('GeminiApiKEy'),
  // The voice asks these, with the same model and the same voice.
  dauph5: gemini('dauph5'),
  dauph6: gemini('dauph6'),
};

const refuse = (status, message) => Response.json({ error: { message } }, { status });

/** Compares hashes, so that the time taken says nothing about the key. */
async function same(one, other) {
  const hash = async (text) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([hash(one), hash(other)]);
  return a.reduce((difference, byte, place) => difference | (byte ^ b[place]), 0) === 0;
}

export async function onRequest({ request, env }) {
  const given = request.headers.get('x-goog-api-key') ?? (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  if (!env.ACCESS_KEY || !given || !(await same(given, env.ACCESS_KEY))) return refuse(401, 'Wrong access key.');

  const { pathname, search } = new URL(request.url);
  const [, , name, ...rest] = pathname.split('/'); // /ai/<provider>/...
  if (name === 'keys') {
    return Response.json(Object.fromEntries(Object.entries(PROVIDERS).map(([key, { secret }]) => [key, Boolean(env[secret])])));
  }
  const provider = Object.hasOwn(PROVIDERS, name) ? PROVIDERS[name] : null;
  const path = `/${rest.join('/')}`;
  if (!provider || request.method !== 'POST' || !provider.path.test(path)) return refuse(404, 'Not available here.');
  if (!env[provider.secret]) return refuse(403, 'This provider has no key.');

  const headers = new Headers();
  for (const kept of ['Content-Type', 'Accept']) if (request.headers.has(kept)) headers.set(kept, request.headers.get(kept));
  provider.sign(headers, env[provider.secret]);
  return fetch(provider.address + path + search, { method: 'POST', headers, body: request.body, redirect: 'manual' });
}
