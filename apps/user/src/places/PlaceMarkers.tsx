import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import * as maplibregl from 'maplibre-gl';
import { ScoreMarker, cx, useUi } from '@dauphine-ey/ui';
import { useTranslation } from '@dauphine-ey/i18n';
import type { MapEstablishment } from '../api/types';
import { categoryLabel } from '../data/category';
import { useMap } from '../map/MapContext';
import { usePlaces } from './PlacesContext';
import { placeMarkerButton, rememberOpener } from './returnTo';

const SOURCE = 'places';
/** About the width of a marker: closer places would cover each other's score, so they are grouped. */
const GROUP_RADIUS = 64;

export type Item =
  | { kind: 'place'; key: string; place: MapEstablishment }
  | { kind: 'group'; key: string; clusterId: number; ids: string[]; lngLat: [number, number]; expansionZoom: number };

/**
 * The places on the map. Each place is a MapLibre HTML marker holding a real button (ScoreMarker from
 * packages/ui) that the keyboard reaches, showing the number of the chosen score; its colour is only an
 * extra cue. Places close enough to cover each other are grouped by the clustering of a GeoJSON source
 * (CONTEXT.md 4.1, *Proposed*): the group is a button with the number of places, which zooms in on them,
 * or lists them when even the closest zoom cannot separate them. The open place is never grouped.
 * The list view stays the full alternative, without groups.
 */
export function PlaceMarkers() {
  const { map } = useMap();
  const { shownPlaces, selectedId } = usePlaces();
  const items = useMapItems(map, shownPlaces, selectedId);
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
      raised={item.kind === 'place' && item.place.id === selectedId}
      lostFocus={lostFocus}
    >
      {item.kind === 'place' ? <PlaceButton place={item.place} /> : <GroupButton map={map} group={item} />}
    </MapMarker>
  ));
}

/**
 * Keeps the list of markers and groups in step with the clustered source. MapLibre groups the places in
 * a worker; the groups are read back when its data or the view changes.
 */
function useMapItems(map: maplibregl.Map | null, places: MapEstablishment[], selectedId: string | null): Item[] {
  const [items, setItems] = useState<Item[]>([]);
  const byId = useRef(new Map<string, MapEstablishment>());
  byId.current = new Map(places.map((p) => [p.id, p]));
  const selected = useRef(selectedId);
  selected.current = selectedId;

  // The source and a layer that draws nothing: MapLibre only loads a source's tiles for a layer, and
  // reads back only the groups of the tiles it draws (not older ones kept from another zoom).
  useEffect(() => {
    if (!map) return;
    map.addSource(SOURCE, {
      type: 'geojson', data: { type: 'FeatureCollection', features: [] },
      cluster: true, clusterRadius: GROUP_RADIUS, maxzoom: 18,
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

  // The open place is left out of the groups and always shown on its own.
  useEffect(() => {
    const source = map?.getSource<maplibregl.GeoJSONSource>(SOURCE);
    source?.setData({
      type: 'FeatureCollection',
      features: places.filter((p) => p.id !== selectedId).map((p) => ({
        type: 'Feature', properties: { id: p.id },
        geometry: { type: 'Point', coordinates: [p.position.longitude, p.position.latitude] },
      })),
    });
  }, [map, places, selectedId]);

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
      const open = selected.current ? byId.current.get(selected.current) : undefined;
      if (open && !seen.has(open.id)) found.push({ kind: 'place', key: open.id, place: open });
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
  /** Drawn above its neighbours (the open place). A marker with the focus or the pointer always is (index.css). */
  raised: boolean;
  /** Where a marker taken off the map with the focus leaves its places' ids. */
  lostFocus: RefObject<{ ids: string[]; at: number } | null>;
  children: ReactNode;
}

/** One MapLibre marker, with React content through a portal, which keeps React context. */
function MapMarker({ map, lngLat, ids, raised, lostFocus, children }: MapMarkerProps) {
  const [holder] = useState(() => document.createElement('div'));
  const marker = useRef<maplibregl.Marker | null>(null);
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    const created = new maplibregl.Marker({ element: holder, anchor: 'center' }).setLngLat(lngLat).addTo(map);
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

  useLayoutEffect(() => {
    // Lets the card, the way back from a page and the actions on places find this marker or group.
    if (ids.length === 1) holder.dataset.placeId = ids[0];
    else holder.dataset.placeIds = ids.join(' ');
    holder.style.zIndex = raised ? '2' : '';
  }, [holder, ids, raised]);

  return createPortal(children, holder);
}

function PlaceButton({ place }: { place: MapEstablishment }) {
  const { t } = useTranslation();
  const { shownNeed: need, highlightedIds, selectedId, selectPlace } = usePlaces();
  const navigate = useNavigate();
  const { key } = useLocation();
  const dimmed = highlightedIds !== null && !highlightedIds.includes(place.id);
  const selected = place.id === selectedId;
  return (
    <span className={cx('block transition-transform motion-reduce:transition-none', selected && 'scale-125', dimmed && 'opacity-40')}>
      <ScoreMarker
        score={place.scores[need]} need={need}
        name={t('place.label', { name: place.name, category: categoryLabel(t, place.category) })}
        // Opens the establishment page; the place stays selected for when the person comes back.
        onPress={() => {
          selectPlace(place.id);
          rememberOpener(key, { placeId: place.id, from: 'marker' });
          void navigate(`/place/${place.id}`);
        }}
        // 44 px target, above the shared marker's 36 px height.
        className="min-h-11 min-w-11 justify-center"
      />
    </span>
  );
}

/** A group of places: zooms in until they separate, or lists them when they never do. */
export function GroupButton({ map, group }: { map: maplibregl.Map; group: Extract<Item, { kind: 'group' }> }) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { places, highlightedIds } = usePlaces();
  const { key } = useLocation();
  const [listed, setListed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const count = group.ids.length;
  const n = formatNumber(count);
  const canZoom = group.expansionZoom <= map.getMaxZoom();
  const dimmed = highlightedIds !== null && !group.ids.some((id) => highlightedIds.includes(id));
  const members = group.ids.map((id) => places.find((p) => p.id === id)).filter((p) => p !== undefined);

  const press = () => {
    if (!canZoom) return setListed(!listed);
    // The focus stays on this button until the group splits, then moves to what replaces it.
    map.easeTo({ center: group.lngLat, zoom: group.expansionZoom });
  };

  return (
    <div className={cx('relative', dimmed && 'opacity-40')}>
      <button
        ref={button} type="button" onClick={press}
        aria-label={t(canZoom ? 'map.group.zoom' : 'map.group.list', { count, n })}
        aria-expanded={canZoom ? undefined : listed}
        className="grid size-11 cursor-pointer place-items-center rounded-full border-[3px] border-white bg-brand-night text-base font-bold text-white shadow-[0_2px_8px_rgb(0_0_0/0.5)] tabular-nums outline-offset-2 hover:bg-brand-deep focus-visible:outline-4 focus-visible:outline-ink"
      >
        {/* Same number as in the button's name (WCAG 2.5.3). */}
        <span aria-hidden>{n}</span>
      </button>
      {!canZoom && listed && (
        <ul
          aria-label={t('map.group.places')}
          onKeyDown={(e) => { if (e.key === 'Escape') { setListed(false); button.current?.focus(); } }}
          className="absolute start-0 top-full z-1 mt-2 grid w-max max-w-64 gap-1 rounded-xl bg-surface p-2 text-ink shadow-control"
        >
          {members.map((place) => (
            <li key={place.id}>
              <Link
                to={`/place/${place.id}`}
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
