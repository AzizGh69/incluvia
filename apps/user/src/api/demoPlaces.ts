import type { PlacesApi } from './contract.ts';
import type { EstablishmentDetails } from './types.ts';

/** The most places the demo assistant reads, so a large database never sends a burst of requests. */
export const DEMO_PLACES_MAX = 50;

/**
 * DEMO ONLY, while POST /api/assistant/messages answers 501 (api/demoFallback.ts): the fake assistant needs
 * the details (scores, criteria) of the places it may recommend. With the real API, they are read from it
 * once, so the demo's answers name real places of the database, which the map and the place pages can open.
 */
export function demoPlacesFrom(api: PlacesApi): () => Promise<EstablishmentDetails[]> {
  let loading: Promise<EstablishmentDetails[]> | null = null;
  return () => {
    loading ??= api.getEstablishments(null)
      .then((places) => Promise.all(places.slice(0, DEMO_PLACES_MAX).map((place) => api.getEstablishment(place.id))))
      // After a failure (the server asleep or down), the next message tries again.
      .catch((error: unknown) => { loading = null; throw error; });
    return loading;
  };
}
