import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { LngLatBounds } from 'maplibre-gl';
import { getEstablishments } from '../data/establishments';
import type { Establishment, ScoreKey } from '../data/types';
import { useMap } from '../map/MapContext';

/**
 * Everything the map shows about places, kept in one state, with one function per map action of the
 * user assistant (CONTEXT.md 8.9, D-25). The assistant is not connected yet: when it is, the actions it
 * returns call these functions and nothing else, so a person can do by hand all that the assistant does.
 */
export interface PlacesState {
  places: Establishment[];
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
  | { type: 'loaded'; places: Establishment[] }
  | { type: 'show'; ids: string[] }
  | { type: 'select'; id: string | null }
  | { type: 'need'; need: ScoreKey }
  | { type: 'clear' };

function reducer(state: PlacesState, action: Action): PlacesState {
  switch (action.type) {
    case 'loaded': return { ...state, places: action.places };
    case 'show': return { ...state, highlightedIds: action.ids };
    case 'select': return { ...state, selectedId: action.id };
    case 'need': return { ...state, need: action.need };
    case 'clear': return { ...state, highlightedIds: null, selectedId: null };
  }
}

const PlacesContext = createContext<(PlacesState & PlacesActions) | null>(null);

/** Loads the places and shares them, with the actions, with everything inside. Must sit inside <MapView>. */
export function PlacesProvider({ initialNeed, children }: { initialNeed: () => ScoreKey; children: ReactNode }) {
  const { map } = useMap();
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    places: [], highlightedIds: null, selectedId: null, need: initialNeed(),
  }));

  useEffect(() => {
    let current = true;
    void getEstablishments().then((places) => { if (current) dispatch({ type: 'loaded', places }); });
    return () => { current = false; };
  }, []);

  const find = useCallback((id: string) => state.places.find((p) => p.id === id), [state.places]);

  const showPlaces = useCallback((ids: string[]) => {
    const found = ids.map(find).filter((p): p is Establishment => p !== undefined);
    dispatch({ type: 'show', ids: found.map((p) => p.id) });
    if (!map || found.length === 0) return;
    const bounds = new LngLatBounds();
    found.forEach((p) => bounds.extend([p.position.lng, p.position.lat]));
    map.fitBounds(bounds, { padding: 80, maxZoom: 15 });
  }, [find, map]);

  const focusPlace = useCallback((id: string) => {
    const place = find(id);
    if (!place) return;
    dispatch({ type: 'select', id });
    map?.easeTo({ center: [place.position.lng, place.position.lat], zoom: Math.max(map.getZoom(), 14) });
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
