// Runs on Cloudflare Pages, for every address of a site that starts with /api (docs/HOSTING.md, option D).
// The sites keep a fixed address, and this passes the calls to the API, wherever its tunnel is at the moment:
// scripts/online.py writes the address in the store LINK each time the tunnel starts.

const offline = (status = 503) =>
  Response.json(
    { code: 'server_unavailable', message: 'The server is not running for now.', fields: [], status: 'error' },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );

export async function onRequest({ request, env }) {
  const link = await env.LINK.get('backend', { type: 'json', cacheTtl: 30 });
  if (!link) return offline();
  const { pathname, search } = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete('host');
  // The API limits logins by address. It believes this one only with the key, which visitors never see.
  headers.set('X-Client-Address', request.headers.get('CF-Connecting-IP') ?? '');
  headers.set('X-Proxy-Key', link.key);
  try {
    const answer = await fetch(link.url + pathname + search, {
      method: request.method, headers, body: request.body, redirect: 'manual',
      // Reading takes less than a second. A closed tunnel can stay silent, and the app then tries again.
      signal: request.method === 'GET' ? AbortSignal.timeout(8000) : undefined,
    });
    // 502 and 530: the tunnel is open without the API behind it, or closed.
    return answer.status === 502 || answer.status >= 520 ? offline() : answer;
  } catch {
    return offline();
  }
}
