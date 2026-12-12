import { postedReviews } from '../api';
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
  return { ...place, promo_codes, ...withPostedReviews(place) };
}

/** Counts the reviews posted with the fake API in this tab, as the API would after saving them. */
function withPostedReviews({ id, review_count, average_stars }: EstablishmentDetails) {
  const posted = postedReviews(id);
  if (posted.length === 0) return { review_count, average_stars };
  const total = (average_stars ?? 0) * review_count + posted.reduce((sum, r) => sum + r.stars, 0);
  const count = review_count + posted.length;
  return { review_count: count, average_stars: Math.round((total / count) * 10) / 10 };
}

/** GET /api/establishments/{id}/reviews: one page of reviews, newest first. */
export async function getReviews(id: string, { limit, offset }: Paging): Promise<ReviewPage> {
  const sample = reviews[id];
  if (!sample) throw notFound();
  // Newest first: the reviews posted in this tab come before the sample ones.
  const all = [...postedReviews(id), ...sample];
  return { items: all.slice(offset, offset + limit), total: all.length };
}
