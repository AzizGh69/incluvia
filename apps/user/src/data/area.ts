import type { Area } from '../api/contract.ts';
import type { Position } from '../api/types.ts';

/*
 * The visible area of the map, as GET /api/establishments takes it. Its edges are pushed out to the next
 * hundredth of a degree (about 1 km): a small move then asks for the same area, which TanStack Query
 * already holds, instead of a new search.
 */
const STEP = 100;

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
const down = (value: number, limit: number) => clamp(Math.floor(value * STEP) / STEP, limit);
const up = (value: number, limit: number) => clamp(Math.ceil(value * STEP) / STEP, limit);

/** The area pushed out to whole hundredths of a degree, within the contract's limits. */
export function snapArea({ west, south, east, north }: Area): Area {
  return { west: down(west, 180), south: down(south, 90), east: up(east, 180), north: up(north, 90) };
}

export const sameArea = (a: Area | null, b: Area | null) =>
  a === b || (a !== null && b !== null && a.west === b.west && a.south === b.south && a.east === b.east && a.north === b.north);

/** Whether a position is in the area, edges included, as PostGIS's ST_Intersects counts it. */
export const inArea = ({ longitude, latitude }: Position, { west, south, east, north }: Area) =>
  west <= longitude && longitude <= east && south <= latitude && latitude <= north;
