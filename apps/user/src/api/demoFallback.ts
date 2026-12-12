import type { Api } from './contract.ts';
import { ApiError, ERROR_CODES } from './types.ts';

/*
 * *Proposed* (issue #2): with the real API, each route is asked of it, route by route. The routes listed
 * here still answer 501 `not_built` on the backend: while they do, the fake API answers instead, and the
 * assistant's replies say "réponse de démo". Once a route answers, it is used, even before it leaves the list.
 *
 * THE ONE LIST TO EMPTY when Aziz has built these routes. Only routes whose fake answer cannot be taken for
 * real data belong here: never accounts or reviews, which must reach the database.
 */
export const DEMO_UNTIL_BUILT = ['askAssistant', 'transcribe', 'speak'] as const satisfies readonly (keyof Api)[];

type DemoRoute = (typeof DEMO_UNTIL_BUILT)[number];

const isNotBuilt = (error: unknown) => error instanceof ApiError && error.code === ERROR_CODES.notBuilt;

/** Marks the assistant's replies of the fake API, so the chat can say they are a demo. */
export function markDemoReplies(fake: Api): Api {
  return { ...fake, askAssistant: async (question) => ({ ...(await fake.askAssistant(question)), demo: true }) };
}

/**
 * The real API, except that each route of `routes` falls back to `demo()` while the real one answers 501
 * `not_built`. After a first 501, the route goes straight to the demo for the rest of the visit. `demo` is
 * called only then, so a fake API that loads data (the places for the fake assistant) loads it only if needed.
 */
export function withDemoFallback<T extends Api>(real: T, demo: () => Api, routes: readonly DemoRoute[] = DEMO_UNTIL_BUILT): T {
  const notBuilt = new Set<DemoRoute>();
  let fake: Api | null = null;
  const demoApi = () => (fake ??= markDemoReplies(demo()));
  const routed = { ...real };
  for (const route of routes) {
    const ask = real[route] as (...input: unknown[]) => Promise<unknown>;
    const fallback = (...input: unknown[]) => (demoApi()[route] as (...input: unknown[]) => Promise<unknown>)(...input);
    (routed as Record<DemoRoute, unknown>)[route] = async (...input: unknown[]) => {
      if (notBuilt.has(route)) return fallback(...input);
      try {
        return await ask(...input);
      } catch (error) {
        if (!isNotBuilt(error)) throw error;
        notBuilt.add(route);
        return fallback(...input);
      }
    };
  }
  return routed;
}
