import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LngLatBounds, type PaddingOptions } from 'maplibre-gl';
import type { MapEstablishment, NeedCode, Position } from '../api/types';
import { establishmentsQuery } from '../data/queries';
import type { ScoreKey } from '../data/scores';
import { useMap } from '../map/MapContext';
import { useVisibleArea } from '../map/useVisibleArea';

/** The assistant's filters (`set_filters`). Kept in memory only: a need can reveal a disability (CONTEXT.md 8). */
export interface AssistantFilters {
  needs: NeedCode[];
  /** Places under this score, for each need (or overall without a need), are hidden. */
  minScore: number | null;
}

/**
 * Everything the map shows about places, kept in one state, with one function per map action of the
 * user assistant (CONTEXT.md 8.9, D-25). The assistant's actions call these functions and nothing else
 * (assistant/runActions.ts), so a person can do by hand all that the assistant does.
 */
/** Where the search of the visible area stands, for the message over the map (PlacesStatus). */
export interface PlacesLoad {
  /** No answer yet for the area shown (the first search, or a server that is waking up). */
  waiting: boolean;
  /** The last search failed. The places already shown stay. */
  failed: boolean;
  retry: () => void;
}

export interface PlacesState {
  /** The places of the visible area, and those the assistant has just put forward or opened. */
  places: MapEstablishment[];
  load: PlacesLoad;
  /** The places on the map and in the list: all of them, or those that pass the assistant's filters. */
  shownPlaces: MapEstablishment[];
  /** Places put forward by showPlaces(), or null when none are. The others are dimmed. */
  highlightedIds: string[] | null;
  /** The open place, or null. */
  selectedId: string | null;
  /** The person's own choice of score ("Mon besoin"): overall, or the score of one need. */
  need: ScoreKey;
  /** The assistant's filters, or null. Undone by clear(). */
  filters: AssistantFilters | null;
  /** The score shown on markers: the need of the assistant's filters while they apply, else the person's choice. */
  shownNeed: ScoreKey;
}

export interface PlacesActions {
  /** `show_places`: put these places forward and fit the map to them. Unknown ids are ignored. */
  showPlaces: (ids: string[]) => void;
  /** `focus_place`: move the map to a place and open it. */
  focusPlace: (id: string) => void;
  /** "Mon besoin": the person's own choice of score for every marker. */
  setNeedFilter: (need: ScoreKey) => void;
  /**
   * `set_filters`: replaces the assistant's filters. The markers show the first need's score, and places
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
  /**
   * The places of an assistant's answer, which may lie outside the visible area: showPlaces() and
   * focusPlace() can then find them before the map has moved there and searched again.
   */
  learnPlaces: (places: MapEstablishment[]) => void;
}

type Action =
  | { type: 'show'; ids: string[] }
  | { type: 'select'; id: string | null }
  | { type: 'need'; need: ScoreKey }
  | { type: 'filters'; filters: AssistantFilters }
  | { type: 'clear' };

type OwnState = Omit<PlacesState, 'places' | 'load' | 'shownPlaces' | 'shownNeed'>;

function reducer(state: OwnState, action: Action): OwnState {
  switch (action.type) {
    case 'show': return { ...state, highlightedIds: action.ids };
    case 'select': return { ...state, selectedId: action.id };
    case 'need': return { ...state, need: action.need };
    case 'filters': return { ...state, filters: action.filters };
    case 'clear': return { ...state, highlightedIds: null, selectedId: null, filters: null };
  }
}

const NO_PLACES: MapEstablishment[] = [];

/**
 * Room around the places when the map fits them: the parts of the map that the screen's header and the
 * open assistant panel cover (their sizes are set on the root, see App.tsx and AssistantPanel.tsx).
 */
function visiblePadding(map: maplibregl.Map): PaddingOptions {
  const style = getComputedStyle(document.documentElement);
  const px = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
  const { width, height } = map.getContainer().getBoundingClientRect();
  const wide = width >= 640; // The panel is beside the map from Tailwind's `sm`, a sheet below it under.
  const top = Math.min(Math.max(80, px('--map-header-bottom') + 40), height / 3);
  const bottom = Math.min(Math.max(80, wide ? 0 : px('--chat-cover') + 20), height - top - 80);
  const side = wide ? Math.min(px('--chat-inline'), width - 200) : 0;
  const rtl = document.documentElement.dir === 'rtl';
  return { top, bottom: Math.max(20, bottom), left: 60 + (rtl ? side : 0), right: 60 + (rtl ? 0 : side) };
}

/** Whether a place passes the assistant's filters: each need's score (or the overall one) at least the minimum. */
export function passesFilters(place: MapEstablishment, filters: AssistantFilters | null): boolean {
  if (!filters || filters.minScore === null) return true;
  const keys: ScoreKey[] = filters.needs.length > 0 ? filters.needs : ['overall'];
  return keys.every((key) => place.scores[key] >= filters.minScore!);
}

const PlacesContext = createContext<(PlacesState & PlacesActions) | null>(null);

/** Loads the places and shares them, with the actions, with everything inside. Must sit inside <MapView>. */
export function PlacesProvider({ initialNeed, children }: { initialNeed: () => ScoreKey; children: ReactNode }) {
  const { map } = useMap();
  const [own, dispatch] = useReducer(reducer, undefined, () => ({
    highlightedIds: null, selectedId: null, need: initialNeed(), filters: null,
  }));
  const area = useVisibleArea(map);
  const query = useQuery(establishmentsQuery(area));
  const found = query.data ?? NO_PLACES;
  // Places named by the assistant, kept for this visit. Only those it shows or opens are added to the map.
  const learned = useRef(new Map<string, MapEstablishment>());
  const [learnedCount, setLearnedCount] = useState(0);
  const places = useMemo(() => {
    const wanted = new Set([...(own.highlightedIds ?? []), ...(own.selectedId ? [own.selectedId] : [])]);
    const extra = [...learned.current.values()].filter((p) => wanted.has(p.id) && !found.some((f) => f.id === p.id));
    return extra.length > 0 ? [...found, ...extra] : found;
    // learnedCount changes when the assistant names new places.
  }, [found, own.highlightedIds, own.selectedId, learnedCount]);
  const { refetch } = query;
  const load = useMemo<PlacesLoad>(() => ({
    waiting: query.isPending || (query.isPlaceholderData && query.isFetching),
    failed: query.isError,
    retry: () => void refetch(),
  }), [query.isPending, query.isPlaceholderData, query.isFetching, query.isError, refetch]);
  const state = useMemo(() => ({
    ...own,
    places,
    load,
    shownPlaces: own.filters ? places.filter((p) => passesFilters(p, own.filters)) : places,
    shownNeed: own.filters?.needs[0] ?? own.need,
  }), [own, places, load]);

  const find = useCallback((id: string) => places.find((p) => p.id === id) ?? learned.current.get(id), [places]);
  const learnPlaces = useCallback((list: MapEstablishment[]) => {
    list.forEach((p) => learned.current.set(p.id, p));
    setLearnedCount(learned.current.size);
  }, []);

  const showPlaces = useCallback((ids: string[]) => {
    const found = ids.map(find).filter((p): p is MapEstablishment => p !== undefined);
    dispatch({ type: 'show', ids: found.map((p) => p.id) });
    if (!map || found.length === 0) return;
    const bounds = new LngLatBounds();
    found.forEach((p) => bounds.extend([p.position.longitude, p.position.latitude]));
    map.fitBounds(bounds, { padding: visiblePadding(map), maxZoom: 15 });
  }, [find, map]);

  const focusPlace = useCallback((id: string) => {
    const place = find(id);
    if (!place) return;
    dispatch({ type: 'select', id });
    map?.easeTo({ center: [place.position.longitude, place.position.latitude], zoom: Math.max(map.getZoom(), 14) });
  }, [find, map]);

  const selectPlace = useCallback((id: string | null) => dispatch({ type: 'select', id }), []);
  const setNeedFilter = useCallback((need: ScoreKey) => dispatch({ type: 'need', need }), []);
  const setFilters = useCallback((filters: AssistantFilters) => dispatch({ type: 'filters', filters }), []);
  const moveMap = useCallback((center: Position, zoom: number) => {
    map?.easeTo({ center: [center.longitude, center.latitude], zoom });
  }, [map]);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(
    () => ({ ...state, showPlaces, focusPlace, setNeedFilter, setFilters, moveMap, clear, selectPlace, learnPlaces }),
    [state, showPlaces, focusPlace, setNeedFilter, setFilters, moveMap, clear, selectPlace, learnPlaces],
  );
  return <PlacesContext value={value}>{children}</PlacesContext>;
}

/** The places state and its actions. */
export function usePlaces(): PlacesState & PlacesActions {
  const value = useContext(PlacesContext);
  if (!value) throw new Error('usePlaces must be used inside <PlacesProvider>');
  return value;
}
