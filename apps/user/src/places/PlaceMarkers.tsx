import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import * as maplibregl from 'maplibre-gl';
import { Star } from 'lucide-react';
import { cx, useUi } from '@dauphine-ey/ui';
import { useTranslation } from '@dauphine-ey/i18n';
import type { Place } from '../data/places';
import { useMap } from '../map/MapContext';
import { isInView, visibleOffset } from '../map/visibleArea';
import { PlaceMarker } from './PlaceMarker';
import { usePlaces } from './PlacesContext';
import { usePreview } from './preview';
import { placeMarkerButton, rememberOpener } from './returnTo';

const SOURCE = 'places';
/** About the width of a marker: closer places would cover each other, so they are grouped. */
const GROUP_RADIUS = 46;
/** From this zoom there is room to write the name of each place under its marker. */
const NAMES_FROM_ZOOM = 14;

export type Item =
  | { kind: 'place'; key: string; place: Place }
  | { kind: 'group'; key: string; clusterId: number; ids: string[]; lngLat: [number, number]; expansionZoom: number };

/**
 * The places on the map. Each place is a MapLibre HTML marker holding a real button (PlaceMarker)
 * that the keyboard reaches. Places close enough to cover each other are grouped by the clustering of a GeoJSON source
 * (CONTEXT.md 4.1, *Proposed*): the group is a button with the number of places, which zooms in on them,
 * or lists them when even the closest zoom cannot separate them. The open place is never grouped, nor are the
 * places put forward, while they do not cover each other.
 * The list view stays the full alternative, without groups.
 */
export function PlaceMarkers() {
  const { map } = useMap();
  const { places, shownPlaces, selectedId, highlightedIds, matches } = usePlaces();
  // The open place keeps its marker, even when a search leaves it out.
  const drawn = useMemo(() => {
    const open = places.find((p) => p.id === selectedId);
    return open && !shownPlaces.includes(open) ? [...shownPlaces, open] : shownPlaces;
  }, [places, shownPlaces, selectedId]);
  // What the person is looking for must not hide in a group: the open place, then those of the assistant or the matches.
  const wanted = useMemo(
    () => [...(selectedId ? [selectedId] : []), ...(highlightedIds ?? matches.map((p) => p.id))],
    [selectedId, highlightedIds, matches],
  );
  const alone = useAlone(map, drawn, wanted);
  const items = useMapItems(map, drawn, alone);
  const named = useNamesShown(map, items);
  // When a marker with the focus is replaced (a group opens, or a place joins one), the focus moves to
  // the marker or group that now holds the same places, instead of being lost. The removed marker
  // reports its places. While MapLibre groups the places again, the markers can pass through a state
  // where none holds them yet: the focus then waits for the next update, for a short time only.
  const lostFocus = useRef<{ ids: string[]; at: number } | null>(null);

  useLayoutEffect(() => {
    const lost = lostFocus.current;
    if (!lost) return;
    const active = document.activeElement;
    const target = lost.ids.map(placeMarkerButton).find((b) => b !== null);
    if ((active && active !== document.body && active.isConnected) || Date.now() - lost.at > 2000) {
      lostFocus.current = null; // The person moved on, or the places are no longer on the map.
    } else if (target) {
      lostFocus.current = null;
      target.focus();
    }
  }, [items]);

  if (!map) return null;
  return items.map((item) => (
    <MapMarker
      key={item.key} map={map}
      lngLat={item.kind === 'place' ? [item.place.position.longitude, item.place.position.latitude] : item.lngLat}
      ids={item.kind === 'place' ? [item.place.id] : item.ids}
      anchor={item.kind === 'place' ? 'bottom' : 'center'}
      raised={item.kind === 'place' && alone.includes(item.place.id)}
      lostFocus={lostFocus}
    >
      {item.kind === 'place' ? <PlaceMarker place={item.place} named={named.has(item.place.id)} /> : <GroupButton map={map} group={item} />}
    </MapMarker>
  ));
}

/** Half the width of a name or a marker, and how far under its place a name goes, in pixels. */
const NAME = { half: 66, height: 46 };
const PIN = { half: 24, height: 54 };

/** The places whose name fits under their marker: a name must never cover the score or the name of a neighbour. */
function useNamesShown(map: maplibregl.Map | null, items: Item[]): Set<string> {
  const [shown, setShown] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!map) return;
    const update = () => {
      const next = new Set<string>();
      if (map.getZoom() >= NAMES_FROM_ZOOM) {
        const at = items.map((item) => map.project(item.kind === 'place' ? [item.place.position.longitude, item.place.position.latitude] : item.lngLat));
        const named: number[] = [];
        items.forEach((item, i) => {
          if (item.kind !== 'place') return;
          const { x, y } = at[i]!;
          const free = at.every((other, j) => j === i || Math.abs(other.x - x) > NAME.half + PIN.half || other.y < y || other.y - PIN.height > y + NAME.height)
            && named.every((j) => Math.abs(at[j]!.x - x) > NAME.half * 2 || Math.abs(at[j]!.y - y) > NAME.height);
          if (!free) return;
          named.push(i);
          next.add(item.place.id);
        });
      }
      setShown((now) => (now.size === next.size && [...next].every((id) => now.has(id)) ? now : next));
    };
    update();
    map.on('zoomend', update);
    return () => { map.off('zoomend', update); };
  }, [map, items]);
  return shown;
}

/** The wanted places that can stand on their own at this zoom, the first ones first. The others join the groups. */
function useAlone(map: maplibregl.Map | null, places: Place[], wanted: string[]): string[] {
  const [alone, setAlone] = useState<string[]>([]);
  useEffect(() => {
    if (!map) return;
    const update = () => {
      const kept: { id: string; x: number; y: number }[] = [];
      for (const id of wanted) {
        const place = places.find((p) => p.id === id);
        if (!place) continue;
        const { x, y } = map.project([place.position.longitude, place.position.latitude]);
        if (kept.every((k) => Math.hypot(k.x - x, k.y - y) > GROUP_RADIUS)) kept.push({ id, x, y });
      }
      const next = kept.map((k) => k.id);
      setAlone((now) => (now.join() === next.join() ? now : next));
    };
    update();
    map.on('zoomend', update);
    return () => { map.off('zoomend', update); };
  }, [map, places, wanted]);
  return alone;
}

/**
 * Keeps the list of markers and groups in step with the clustered source. MapLibre groups the places in
 * a worker; the groups are read back when its data or the view changes.
 */
function useMapItems(map: maplibregl.Map | null, places: Place[], alone: string[]): Item[] {
  const [items, setItems] = useState<Item[]>([]);
  const byId = useRef(new Map<string, Place>());
  byId.current = new Map(places.map((p) => [p.id, p]));
  const apart = useRef(alone);
  apart.current = alone;

  // The source and a layer that draws nothing: MapLibre only loads a source's tiles for a layer, and
  // reads back only the groups of the tiles it draws (not older ones kept from another zoom).
  useEffect(() => {
    if (!map) return;
    map.addSource(SOURCE, {
      type: 'geojson', data: { type: 'FeatureCollection', features: [] },
      cluster: true, clusterRadius: GROUP_RADIUS, maxzoom: 19,
      // Up to the map's closest zoom, so places that still cover each other there stay grouped (and listed).
      clusterMaxZoom: 18,
      // Each group carries the ids of its places, so actions on places also find their group.
      clusterProperties: { ids: [['concat', ['accumulated'], ' ', ['get', 'ids']], ['get', 'id']] },
    });
    map.addLayer({ id: `${SOURCE}-read`, type: 'circle', source: SOURCE, paint: { 'circle-radius': 1, 'circle-opacity': 0 } });
    return () => {
      if (!map.style) return; // The map itself is being removed.
      map.removeLayer(`${SOURCE}-read`);
      map.removeSource(SOURCE);
    };
  }, [map]);

  // These places are left out of the groups and shown on their own.
  useEffect(() => {
    const source = map?.getSource<maplibregl.GeoJSONSource>(SOURCE);
    source?.setData({
      type: 'FeatureCollection',
      features: places.filter((p) => !alone.includes(p.id)).map((p) => ({
        type: 'Feature', properties: { id: p.id },
        geometry: { type: 'Point', coordinates: [p.position.longitude, p.position.latitude] },
      })),
    });
  }, [map, places, alone]);

  useEffect(() => {
    if (!map) return;
    let version = 0;
    const update = async () => {
      if (!map.getSource(SOURCE) || !map.isSourceLoaded(SOURCE)) return;
      const current = ++version;
      const source = map.getSource<maplibregl.GeoJSONSource>(SOURCE)!;
      const seen = new Set<string>();
      const found: (Item | Promise<Item>)[] = [];
      // A feature can come back once per tile it touches.
      for (const feature of map.queryRenderedFeatures({ layers: [`${SOURCE}-read`] })) {
        const props = feature.properties ?? {};
        if (props.cluster) {
          const clusterId = Number(props.cluster_id);
          const key = `group-${clusterId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const lngLat = (feature.geometry as unknown as { coordinates: [number, number] }).coordinates;
          const ids = String(props.ids).split(' ');
          found.push(source.getClusterExpansionZoom(clusterId).then(
            (expansionZoom) => ({ kind: 'group', key, clusterId, ids, lngLat, expansionZoom }),
          ));
        } else {
          const place = byId.current.get(String(props.id));
          if (!place || seen.has(place.id)) continue;
          seen.add(place.id);
          found.push({ kind: 'place', key: place.id, place });
        }
      }
      for (const id of apart.current) {
        const place = byId.current.get(id);
        if (place && !seen.has(id)) found.push({ kind: 'place', key: id, place });
      }
      const next = await Promise.all(found);
      if (current === version) setItems(next);
    };
    const onData = (e: maplibregl.MapSourceDataEvent) => { if (e.sourceId === SOURCE && e.isSourceLoaded) void update(); };
    const onMove = () => { void update(); };
    map.on('sourcedata', onData);
    map.on('moveend', onMove);
    map.on('idle', onMove);
    void update();
    return () => {
      version = -1;
      map.off('sourcedata', onData);
      map.off('moveend', onMove);
      map.off('idle', onMove);
    };
  }, [map]);

  return items;
}

interface MapMarkerProps {
  map: maplibregl.Map;
  lngLat: [number, number];
  ids: string[];
  /** The part of the marker that touches its position: the point of a place, the middle of a group. */
  anchor: 'bottom' | 'center';
  /** Drawn above its neighbours (the open place, and those put forward). A marker with the focus or the pointer always is (index.css). */
  raised: boolean;
  /** Where a marker taken off the map with the focus leaves its places' ids. */
  lostFocus: RefObject<{ ids: string[]; at: number } | null>;
  children: ReactNode;
}

/** One MapLibre marker, with React content through a portal, which keeps React context. */
function MapMarker({ map, lngLat, ids, anchor, raised, lostFocus, children }: MapMarkerProps) {
  const [holder] = useState(() => document.createElement('div'));
  const marker = useRef<maplibregl.Marker | null>(null);
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    const created = new maplibregl.Marker({ element: holder, anchor, offset: [0, 0] }).setLngLat(lngLat).addTo(map);
    // MapLibre makes the holder a "button" named "Map marker"; the real button is inside it.
    holder.removeAttribute('role');
    holder.removeAttribute('aria-label');
    holder.removeAttribute('tabindex');
    marker.current = created;
    // Put back after being taken off (React's StrictMode does it once in development): keep the focus.
    if (hadFocus.current) {
      hadFocus.current = false;
      lostFocus.current = null;
      holder.querySelector('button')?.focus();
    }
    return () => {
      hadFocus.current = holder.contains(document.activeElement);
      if (hadFocus.current) lostFocus.current = { ids, at: Date.now() };
      created.remove();
      marker.current = null;
    };
    // Created once: lngLat is left out on purpose, and kept up to date below.
  }, [map, holder]);

  useLayoutEffect(() => { marker.current?.setLngLat(lngLat); }, [lngLat[0], lngLat[1]]);

  // Reached with the keyboard while a panel or the edge hides it: the map brings it into view (WCAG 2.4.11).
  useEffect(() => {
    const onFocus = (event: FocusEvent) => {
      const at = marker.current?.getLngLat().toArray();
      if (at && event.target instanceof Element && event.target.matches(':focus-visible') && !isInView(map, at)) {
        map.easeTo({ center: at, offset: visibleOffset(map) });
      }
    };
    holder.addEventListener('focusin', onFocus);
    return () => holder.removeEventListener('focusin', onFocus);
  }, [map, holder]);

  useLayoutEffect(() => {
    // Lets the card, the way back from a page and the actions on places find this marker or group.
    if (ids.length === 1) holder.dataset.placeId = ids[0];
    else holder.dataset.placeIds = ids.join(' ');
    holder.style.zIndex = raised ? '2' : '';
  }, [holder, ids, raised]);

  return createPortal(children, holder);
}

/** A group of places: zooms in until they separate, or lists them when they never do. */
export function GroupButton({ map, group }: { map: maplibregl.Map; group: Extract<Item, { kind: 'group' }> }) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { places, highlightedIds, matches } = usePlaces();
  const { preview } = usePreview();
  const { key, search } = useLocation();
  const [listed, setListed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const count = group.ids.length;
  const n = formatNumber(count);
  const canZoom = group.expansionZoom <= map.getMaxZoom();
  const dimmed = highlightedIds !== null && !group.ids.some((id) => highlightedIds.includes(id));
  const strong = preview !== null && group.ids.includes(preview.id);
  const members = group.ids.map((id) => places.find((p) => p.id === id)).filter((p) => p !== undefined);

  const press = () => {
    if (!canZoom) return setListed(!listed);
    // The focus stays on this button until the group splits, then moves to what replaces it.
    map.easeTo({ center: group.lngLat, zoom: group.expansionZoom, offset: visibleOffset(map) });
  };

  return (
    <div className={cx('relative', dimmed && 'opacity-40')}>
      <button
        ref={button} type="button" onClick={press}
        aria-label={t(canZoom ? 'map.group.zoom' : 'map.group.list', { count, n })}
        aria-expanded={canZoom ? undefined : listed}
        className={cx(
          'place-pin relative grid cursor-pointer place-items-center rounded-full border-3 border-brand-500 bg-fill text-lg font-bold text-on-fill tabular-nums',
          'transition-[scale] duration-150 hover:scale-108 motion-reduce:transition-none',
          count >= 10 ? 'size-14' : 'size-12', strong && 'scale-115',
        )}
      >
        {/* Same number as in the button's name (WCAG 2.5.3). */}
        <span aria-hidden>{n}</span>
        {highlightedIds === null && group.ids.some((id) => matches.some((p) => p.id === id)) && (
          <span aria-hidden className="absolute -top-1.5 -left-1.5 grid size-5.5 place-items-center rounded-full border-2 border-white bg-[#fcb316] text-[#3a1657]"><Star className="size-3.5 fill-current" /></span>
        )}
      </button>
      {!canZoom && listed && (
        <ul
          aria-label={t('map.group.places')}
          onKeyDown={(e) => { if (e.key === 'Escape') { setListed(false); button.current?.focus(); } }}
          className="absolute start-0 top-full z-1 mt-2 grid w-max max-w-64 gap-1 rounded-2xl bg-surface p-2 text-ink shadow-float"
        >
          {members.map((place) => (
            <li key={place.id}>
              <Link
                to={{ pathname: `/place/${place.id}`, search }} state={{ mapKey: key }}
                onClick={() => rememberOpener(key, { placeId: place.id, from: 'marker' })}
                className="flex min-h-11 items-center rounded-lg px-2 text-brand-700 underline underline-offset-4 hover:bg-canvas"
              >
                {place.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
