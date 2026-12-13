import { placesApi, postedReviews } from '../api';
import { ApiError, type EstablishmentDetails, type MapEstablishment, type Paging, type ReviewPage } from '../api/types';
import type { Declared, Place, PlaceDetails } from './places';
import samplePlaces from './sample-establishments.json';
import sampleListed from './sample-listed.json';
import sampleReviews from './sample-reviews.json';
import { NO_STARS, addStars, averageStars } from './stars';

/*
 * The user app's access to establishments. Each function has the shape of an API route in Aziz's
 * contract (backend/openapi.json). It asks the real API when VITE_API_URL is set, and reads the sample
 * files otherwise; the screens and TanStack Query work the same way with both.
 */

// The JSON files follow the contract; TypeScript only widens some literal types (such as the result codes).
const places = samplePlaces as EstablishmentDetails[];
const reviews = sampleReviews as Record<string, ReviewPage['items']>;

const notFound = () => new ApiError(404, { code: 'not_found', message: 'No such item.', fields: [] });

/** The API sends only the codes valid today; the sample file also holds an expired one. */
function validToday(codes: EstablishmentDetails['promo_codes']) {
  const today = new Date().toISOString().slice(0, 10);
  return codes.filter((c) => (!c.valid_from || c.valid_from <= today) && (!c.valid_until || today <= c.valid_until));
}

/*
 * Fictional places that a business listed and that nobody has visited. The API only sends visited places, so these show what the
 * app does with the others. They are added only next to other sample places: a real map never gets them.
 */
const listed: PlaceDetails[] = sampleListed.map(({ declared, ...place }) => ({
  ...place, declared: declared as Declared, scores: null, verified: false, verified_by: null, is_sample: true, distance_m: null,
  promo_codes: [], phone: null, criteria: [], review_count: 0, average_stars: null, accessibility_feedback: { scores: [], problems: [] },
}));

/** Whether a place comes from the sample listings above, which the API does not know: it cannot receive a review. */
export const isSampleListing = (id: string) => listed.some((p) => p.id === id);

/** Every place of the map: those the API sends, which were all visited, and the sample listings in a demo. */
export async function getPlaces(): Promise<Place[]> {
  const visited = (await getEstablishments()).map((place) => ({ ...place, verified: true }));
  return visited.some((p) => p.is_sample) ? [...visited, ...listed] : visited;
}

export async function getPlace(id: string): Promise<PlaceDetails> {
  const own = listed.find((p) => p.id === id);
  if (own) return own;
  const place = await getEstablishment(id);
  return { ...place, verified: true, verified_by: place.verified_by ?? null, declared: {} };
}

/** GET /api/establishments, without the search filters yet: every place, with what the map needs. */
export async function getEstablishments(): Promise<MapEstablishment[]> {
  if (placesApi) return placesApi.getEstablishments();
  // `distance_m` is null: the map does not search near a position yet. A distance is shown only once it is not null.
  return places.map(({ id, name, category, city, position, scores, is_sample, distance_m, promo_codes }) => ({
    id, name, category, city, position, scores, is_sample, distance_m, promo_codes: validToday(promo_codes),
  }));
}

/** GET /api/establishments/{id}: everything on the establishment page, except the reviews. */
export async function getEstablishment(id: string): Promise<EstablishmentDetails> {
  if (placesApi) return placesApi.getEstablishment(id);
  const place = places.find((p) => p.id === id);
  if (!place) throw notFound();
  return { ...place, promo_codes: validToday(place.promo_codes), ...withPostedReviews(place) };
}

/**
 * Counts the reviews posted with the fake API in this tab, as the API would after saving them: from the
 * sum and the number of stars, since the sample file's average is already rounded (3.7 for 3.67).
 * The page rounds the average when it shows it.
 */
function withPostedReviews({ id, review_count, average_stars }: EstablishmentDetails) {
  const posted = postedReviews(id);
  if (posted.length === 0) return { review_count, average_stars };
  const sample = addStars(NO_STARS, (reviews[id] ?? []).map((r) => r.stars));
  const totals = addStars(sample, posted.map((r) => r.stars));
  return { review_count: totals.count, average_stars: averageStars(totals) };
}

/** GET /api/establishments/{id}/reviews: one page of reviews, newest first. */
export async function getReviews(id: string, { limit, offset }: Paging): Promise<ReviewPage> {
  if (isSampleListing(id)) return { items: [], total: 0 };
  if (placesApi) return placesApi.getReviews(id, { limit, offset });
  const sample = reviews[id];
  if (!sample) throw notFound();
  // Newest first: the reviews posted in this tab come before the sample ones.
  const all = [...postedReviews(id), ...sample];
  return { items: all.slice(offset, offset + limit), total: all.length };
}
