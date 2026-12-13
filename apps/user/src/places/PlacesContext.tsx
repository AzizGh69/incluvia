import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LngLatBounds } from 'maplibre-gl';
import type { NeedCode, Position } from '../api/types';
import { MAIN_CATEGORIES } from '../data/categoryLook';
import type { Place } from '../data/places';
import { establishmentsQuery } from '../data/queries';
import { NEEDS, type Need } from '../data/scores';
import { useMap } from '../map/MapContext';
import { fitPadding, visibleOffset } from '../map/visibleArea';
import { topMatches } from './matching';
import { usePreferences } from './preferences';

/** The assistant's filters (`set_filters`). Kept in memory only: a need can reveal a disability (CONTEXT.md 8). */
export interface AssistantFilters {
  needs: NeedCode[];
  /** Places under this score, for each need (or any of them without a need), are hidden. */
  minScore: number | null;
}

/** What the person searches by hand: words, and one kind of place. */
export interface Browse {
  text: string;
  /** A kind of place, `OTHER_KINDS` for all but the main ones, or null for all. */
  category: string | null;
}
export const OTHER_KINDS = '*others';
const NO_BROWSE: Browse = { text: '', category: null };

/**
 * Everything the map shows about places, kept in one state, with one function per map action of the
 * user assistant (CONTEXT.md 8.9, D-25). The assistant's actions call these functions and nothing else
 * (assistant/runActions.ts), so a person can do by hand all that the assistant does.
 */
export interface PlacesState {
  /** Every place. */
  places: Place[];
  /** The places on the map and in the list: those that pass the person's search and the assistant's filters. */
  shownPlaces: Place[];
  /** Places put forward by showPlaces(), or null when none are. The others are dimmed. */
  highlightedIds: string[] | null;
  /** The open place, or null. */
  selectedId: string | null;
  /** The person's best matches (matching.ts), best first. Empty without preferences. The others are never hidden. */
  matches: Place[];
  /** The person's own search. */
  browse: Browse;
  /** The assistant's filters, or null. Undone by clear(). */
  filters: AssistantFilters | null;
  /** The needs to show first: those of the assistant's filters while they apply, else the person's. */
  needs: Need[];
}

export interface PlacesActions {
  /** Changes the person's search. */
  setBrowse: (browse: Partial<Browse>) => void;
  /** Moves the map so that these places are all seen. */
  fitPlaces: (places: Place[], animate?: boolean) => void;
  /** `show_places`: put these places forward and fit the map to them. Unknown ids are ignored. */
  showPlaces: (ids: string[]) => void;
  /** `focus_place`: move the map to a place and open it. */
  focusPlace: (id: string) => void;
  /**
   * `set_filters`: replaces the assistant's filters. Places
   * under the minimum score are hidden. Criteria are not filtered here: the map has no criteria per place,
   * so they wait for the real search API.
   */
  setFilters: (filters: AssistantFilters) => void;
  /** `move_map`: centre the map on a position. */
  moveMap: (center: Position, zoom: number) => void;
  /** `clear`: back to the normal map. Keeps the person's own need, and drops the assistant's filters. */
  clear: () => void;
  /** Open a place where it is, without moving the map (a tap on a marker), or close it with null. */
  selectPlace: (id: string | null) => void;
}

type Action =
  | { type: 'show'; ids: string[] }
  | { type: 'select'; id: string | null }
  | { type: 'filters'; filters: AssistantFilters }
  | { type: 'browse'; browse: Partial<Browse> }
  | { type: 'clear' };

type OwnState = Omit<PlacesState, 'places' | 'shownPlaces' | 'needs' | 'matches'>;

function reducer(state: OwnState, action: Action): OwnState {
  switch (action.type) {
    // What the assistant shows must be seen, whatever was searched before.
    case 'show': return { ...state, highlightedIds: action.ids, browse: NO_BROWSE };
    case 'browse': return { ...state, highlightedIds: null, browse: { ...state.browse, ...action.browse } };
    case 'select': return { ...state, selectedId: action.id };
    case 'filters': return { ...state, filters: action.filters };
    case 'clear': return { ...state, highlightedIds: null, selectedId: null, filters: null, browse: NO_BROWSE };
  }
}

const NO_PLACES: Place[] = [];

/** Lower case and without accents or Arabic vowels, so "cafe" finds "Café". */
const fold = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').trim();

/** Whether a place matches the person's own search: every word in its name, category or city. */
export function passesBrowse(place: Place, { text, category }: Browse): boolean {
  if (category === OTHER_KINDS ? MAIN_CATEGORIES.includes(place.category) : category !== null && place.category !== category) return false;
  const words = fold(text).split(/\s+/).filter(Boolean);
  const own = fold(`${place.name} ${place.category} ${place.city}`);
  return words.every((word) => own.includes(word));
}

/** Whether a place passes the assistant's filters: each need's score at least the minimum. A place not assessed yet cannot pass. */
export function passesFilters(place: Place, filters: AssistantFilters | null): boolean {
  if (!filters || filters.minScore === null) return true;
  const keys: readonly NeedCode[] = filters.needs.length > 0 ? filters.needs : NEEDS;
  return keys.every((key) => (place.scores?.[key] ?? -1) >= filters.minScore!);
}

const PlacesContext = createContext<(PlacesState & PlacesActions) | null>(null);

/** Loads the places and shares them, with the actions, with everything inside. Must sit inside <MapView>. */
export function PlacesProvider({ children }: { children: ReactNode }) {
  const { map } = useMap();
  const [own, dispatch] = useReducer(reducer, undefined, () => ({
    highlightedIds: null, selectedId: null, filters: null, browse: NO_BROWSE,
  }));
  const { data: places = NO_PLACES } = useQuery(establishmentsQuery());
  const { preferences } = usePreferences();
  const matches = useMemo(() => topMatches(places, preferences), [places, preferences]);
  const state = useMemo(() => ({
    ...own,
    places,
    shownPlaces: places.filter((p) => passesFilters(p, own.filters) && passesBrowse(p, own.browse)),
    matches,
    needs: own.filters?.needs.length ? NEEDS.filter((need) => own.filters!.needs.includes(need)) : preferences.needs,
  }), [own, places, matches, preferences.needs]);

  const find = useCallback((id: string) => places.find((p) => p.id === id), [places]);

  const fitPlaces = useCallback((list: Place[], animate = true) => {
    if (!map || list.length === 0) return;
    const bounds = new LngLatBounds();
    list.forEach((p) => bounds.extend([p.position.longitude, p.position.latitude]));
    const calm = document.documentElement.dataset.calm === 'true';
    map.fitBounds(bounds, { padding: fitPadding(map), maxZoom: 15, animate: animate && !calm, bearing: 0, pitch: 0 });
  }, [map]);

  const showPlaces = useCallback((ids: string[]) => {
    const found = ids.map(find).filter((p): p is Place => p !== undefined);
    dispatch({ type: 'show', ids: found.map((p) => p.id) });
    fitPlaces(found);
  }, [find, fitPlaces]);

  const focusPlace = useCallback((id: string) => {
    const place = find(id);
    if (!place) return;
    dispatch({ type: 'select', id });
    map?.easeTo({ center: [place.position.longitude, place.position.latitude], zoom: Math.max(map.getZoom(), 14), offset: visibleOffset(map) });
  }, [find, map]);

  const selectPlace = useCallback((id: string | null) => dispatch({ type: 'select', id }), []);
  const setFilters = useCallback((filters: AssistantFilters) => dispatch({ type: 'filters', filters }), []);
  const moveMap = useCallback((center: Position, zoom: number) => {
    map?.easeTo({ center: [center.longitude, center.latitude], zoom, offset: visibleOffset(map) });
  }, [map]);
  const setBrowse = useCallback((browse: Partial<Browse>) => dispatch({ type: 'browse', browse }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(
    () => ({ ...state, showPlaces, focusPlace, setFilters, moveMap, clear, selectPlace, setBrowse, fitPlaces }),
    [state, showPlaces, focusPlace, setFilters, moveMap, clear, selectPlace, setBrowse, fitPlaces],
  );
  return <PlacesContext value={value}>{children}</PlacesContext>;
}

/** The places state and its actions. */
export function usePlaces(): PlacesState & PlacesActions {
  const value = useContext(PlacesContext);
  if (!value) throw new Error('usePlaces must be used inside <PlacesProvider>');
  return value;
}
