import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LngLatBounds } from 'maplibre-gl';
import type { MapEstablishment } from '../api/types';
import { establishmentsQuery } from '../data/queries';
import type { ScoreKey } from '../data/scores';
import { useMap } from '../map/MapContext';

/**
 * Everything the map shows about places, kept in one state, with one function per map action of the
 * user assistant (CONTEXT.md 8.9, D-25). The assistant is not connected yet: when it is, the actions it
 * returns call these functions and nothing else, so a person can do by hand all that the assistant does.
 */
export interface PlacesState {
  places: MapEstablishment[];
  /** Places put forward by showPlaces(), or null when none are. The others are dimmed. */
  highlightedIds: string[] | null;
  /** The open place, or null. */
  selectedId: string | null;
  /** The score shown on markers: overall, or the score of one need. */
  need: ScoreKey;
}

export interface PlacesActions {
  /** `show_places`: put these places forward and fit the map to them. Unknown ids are ignored. */
  showPlaces: (ids: string[]) => void;
  /** `focus_place`: move the map to a place and open it. */
  focusPlace: (id: string) => void;
  /**
   * `set_filters`, for needs only: show this need's score on every marker. Criteria and minimum
   * scores come with the real search API.
   */
  setNeedFilter: (need: ScoreKey) => void;
  /** `clear`: back to the normal map. Keeps the need, which is the person's own choice. */
  clear: () => void;
  /** Open a place where it is, without moving the map (a tap on a marker), or close it with null. */
  selectPlace: (id: string | null) => void;
}

type Action =
  | { type: 'show'; ids: string[] }
  | { type: 'select'; id: string | null }
  | { type: 'need'; need: ScoreKey }
  | { type: 'clear' };

type OwnState = Omit<PlacesState, 'places'>;

function reducer(state: OwnState, action: Action): OwnState {
  switch (action.type) {
    case 'show': return { ...state, highlightedIds: action.ids };
    case 'select': return { ...state, selectedId: action.id };
    case 'need': return { ...state, need: action.need };
    case 'clear': return { ...state, highlightedIds: null, selectedId: null };
  }
}

const NO_PLACES: MapEstablishment[] = [];

const PlacesContext = createContext<(PlacesState & PlacesActions) | null>(null);

/** Loads the places and shares them, with the actions, with everything inside. Must sit inside <MapView>. */
export function PlacesProvider({ initialNeed, children }: { initialNeed: () => ScoreKey; children: ReactNode }) {
  const { map } = useMap();
  const [own, dispatch] = useReducer(reducer, undefined, () => ({
    highlightedIds: null, selectedId: null, need: initialNeed(),
  }));
  const { data: places = NO_PLACES } = useQuery(establishmentsQuery());
  const state = useMemo(() => ({ ...own, places }), [own, places]);

  const find = useCallback((id: string) => places.find((p) => p.id === id), [places]);

  const showPlaces = useCallback((ids: string[]) => {
    const found = ids.map(find).filter((p): p is MapEstablishment => p !== undefined);
    dispatch({ type: 'show', ids: found.map((p) => p.id) });
    if (!map || found.length === 0) return;
    const bounds = new LngLatBounds();
    found.forEach((p) => bounds.extend([p.position.longitude, p.position.latitude]));
    map.fitBounds(bounds, { padding: 80, maxZoom: 15 });
  }, [find, map]);

  const focusPlace = useCallback((id: string) => {
    const place = find(id);
    if (!place) return;
    dispatch({ type: 'select', id });
    map?.easeTo({ center: [place.position.longitude, place.position.latitude], zoom: Math.max(map.getZoom(), 14) });
  }, [find, map]);

  const selectPlace = useCallback((id: string | null) => dispatch({ type: 'select', id }), []);
  const setNeedFilter = useCallback((need: ScoreKey) => dispatch({ type: 'need', need }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(
    () => ({ ...state, showPlaces, focusPlace, setNeedFilter, clear, selectPlace }),
    [state, showPlaces, focusPlace, setNeedFilter, clear, selectPlace],
  );
  return <PlacesContext value={value}>{children}</PlacesContext>;
}

/** The places state and its actions. */
export function usePlaces(): PlacesState & PlacesActions {
  const value = useContext(PlacesContext);
  if (!value) throw new Error('usePlaces must be used inside <PlacesProvider>');
  return value;
}
