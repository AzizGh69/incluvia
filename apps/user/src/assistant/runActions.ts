import type { Position } from '../api/types.ts';
import { NEEDS, type Need } from '../data/scores.ts';

/*
 * Runs the map actions of an assistant reply (CONTEXT.md 8.9, D-25), in order, with the map's own
 * functions (PlacesContext). Only the five actions of the contract are accepted. The reply comes from
 * a language model, so nothing in it is trusted: an unknown type, an unknown place or a wrong value
 * is skipped, and the other actions still run.
 */

export interface ActionTarget {
  showPlaces(ids: string[]): void;
  /** Moves the map to the place and opens its page. */
  focusPlace(id: string): void;
  moveMap(center: Position, zoom: number): void;
  setFilters(filters: { needs: Need[]; minScore: number | null }): void;
  clear(): void;
}

/** What was done, for the short text that tells the person how the map changed. */
export type DoneAction =
  | { type: 'show_places'; ids: string[] }
  | { type: 'focus_place'; id: string }
  | { type: 'move_map'; label: string }
  | { type: 'set_filters'; needs: Need[]; minScore: number | null }
  | { type: 'clear' };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** One action checked against the contract, or null when it must be skipped. */
function check(action: unknown, knownIds: ReadonlySet<string>): DoneAction | null {
  if (!isRecord(action)) return null;
  switch (action.type) {
    case 'show_places': {
      const ids = Array.isArray(action.establishment_ids)
        ? [...new Set(action.establishment_ids.filter((id): id is string => typeof id === 'string' && knownIds.has(id)))]
        : [];
      return ids.length > 0 ? { type: 'show_places', ids } : null;
    }
    case 'focus_place':
      return typeof action.establishment_id === 'string' && knownIds.has(action.establishment_id)
        ? { type: 'focus_place', id: action.establishment_id }
        : null;
    case 'move_map': {
      const center = action.center;
      if (!isRecord(center) || !isNumber(center.longitude) || !isNumber(center.latitude) || !isNumber(action.zoom)) return null;
      if (Math.abs(center.longitude) > 180 || Math.abs(center.latitude) > 90 || action.zoom < 0 || action.zoom > 22) return null;
      return { type: 'move_map', label: typeof action.label === 'string' ? action.label : '' };
    }
    case 'set_filters': {
      const needs = Array.isArray(action.needs)
        ? [...new Set(action.needs.filter((n): n is Need => NEEDS.includes(n as Need)))]
        : [];
      // Only needs that this app does not show: without them the filter would mean something else.
      if (Array.isArray(action.needs) && action.needs.length > 0 && needs.length === 0) return null;
      const minScore = isNumber(action.min_score) && action.min_score >= 0 && action.min_score <= 10 ? action.min_score : null;
      return { type: 'set_filters', needs, minScore };
    }
    case 'clear':
      return { type: 'clear' };
    default:
      return null;
  }
}

/** Runs the accepted actions in order and returns them. `knownIds` are the places the app knows. */
export function runActions(actions: unknown, target: ActionTarget, knownIds: ReadonlySet<string>): DoneAction[] {
  if (!Array.isArray(actions)) return [];
  const done: DoneAction[] = [];
  for (const raw of actions) {
    const action = check(raw, knownIds);
    if (!action) continue;
    try {
      switch (action.type) {
        case 'show_places': target.showPlaces(action.ids); break;
        case 'focus_place': target.focusPlace(action.id); break;
        case 'move_map': {
          const { center, zoom } = raw as { center: Position; zoom: number };
          target.moveMap({ longitude: center.longitude, latitude: center.latitude }, zoom);
          break;
        }
        case 'set_filters': target.setFilters({ needs: action.needs, minScore: action.minScore }); break;
        case 'clear': target.clear(); break;
      }
      done.push(action);
    } catch {
      // One action that fails (the map not ready, for example) does not stop the others.
    }
  }
  return done;
}
