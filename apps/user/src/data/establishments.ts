import samples from './sample-establishments.json';
import type { Establishment } from './types';

/**
 * All establishments shown on the map. For now it reads the sample file; when Aziz's API is ready,
 * only this function changes (to a call such as "establishments in the visible area", CONTEXT.md 8.8).
 * It is already async so the rest of the app does not change then.
 */
export async function getEstablishments(): Promise<Establishment[]> {
  // The JSON types `sample` as boolean; the file only holds sample places, so the cast is safe.
  return samples as Establishment[];
}
