import { ApiError, type EstablishmentDetails, type MapEstablishment, type Paging, type ReviewPage } from '../api/types';
import samplePlaces from './sample-establishments.json';
import sampleReviews from './sample-reviews.json';

/*
 * The user app's access to establishments. Each function has the shape of an API route in Aziz's
 * contract (backend/openapi.json) but reads the sample files. When the API is ready, only the bodies
 * change, to fetch() calls; the screens and TanStack Query keep working as they are.
 */

// The JSON files follow the contract; TypeScript only widens some literal types (such as the result codes).
const places = samplePlaces as EstablishmentDetails[];
const reviews = sampleReviews as Record<string, ReviewPage['items']>;

const notFound = () => new ApiError(404, { code: 'not_found', message: 'No such item.', fields: [] });

/** GET /api/establishments, without the search filters yet: every place, with what the map needs. */
export async function getEstablishments(): Promise<MapEstablishment[]> {
  return places.map(({ id, name, category, city, position, scores, is_sample }) => ({
    id, name, category, city, position, scores, is_sample,
  }));
}

/** GET /api/establishments/{id}: everything on the establishment page, except the reviews. */
export async function getEstablishment(id: string): Promise<EstablishmentDetails> {
  const place = places.find((p) => p.id === id);
  if (!place) throw notFound();
  // The API sends only the codes valid today; the sample file also holds an expired one.
  const today = new Date().toISOString().slice(0, 10);
  const promo_codes = place.promo_codes.filter(
    (c) => (!c.valid_from || c.valid_from <= today) && (!c.valid_until || today <= c.valid_until),
  );
  return { ...place, promo_codes };
}

/** GET /api/establishments/{id}/reviews: one page of reviews, newest first. */
export async function getReviews(id: string, { limit, offset }: Paging): Promise<ReviewPage> {
  const all = reviews[id];
  if (!all) throw notFound();
  return { items: all.slice(offset, offset + limit), total: all.length };
}
