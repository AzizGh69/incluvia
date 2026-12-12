/*
  Map to place an establishment. Three ways to set the marker, so nobody is left out:
  a click (or a tap) on the map, the "place in the centre" button for keyboard users,
  and "use my location" for someone filling the form from the establishment.
*/
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Crosshair, LocateFixed, MapPinPlus } from 'lucide-react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Button, directionOf } from '@dauphine-ey/ui';
import type { Position } from '../api/types';
import { useComfort } from '../comfort';
import { FieldMessage } from '../forms/fields';
import { TUNISIA_BOX } from '../forms/schemas';
import { isLanguage } from '../i18n';

const STREET_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const TUNISIA_BOUNDS: maplibregl.LngLatBoundsLike = [
  [TUNISIA_BOX.west, TUNISIA_BOX.south],
  [TUNISIA_BOX.east, TUNISIA_BOX.north],
];
/**
 * How far the map can be moved. Tunisia is tall and the map is wide, so the limit leaves room
 * on each side: otherwise the whole country could never be shown at once.
 */
const MAX_BOUNDS: maplibregl.LngLatBoundsLike = [
  [TUNISIA_BOX.west - 8, TUNISIA_BOX.south - 1.5],
  [TUNISIA_BOX.east + 8, TUNISIA_BOX.north + 1.5],
];
/** Close enough to see the street and the building. */
const STREET_ZOOM = 16;
const BRAND_COLOUR = '#124366';

type Props = {
  value: Position | null;
  onChange: (position: Position) => void;
  error?: string;
};

export function PositionPicker({ value, onChange, error }: Props) {
  const { t, i18n } = useTranslation();
  const [settings] = useComfort();
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationFailed, setLocationFailed] = useState(false);

  const language = i18n.resolvedLanguage;
  const direction = directionOf(isLanguage(language) ? language : 'fr');
  const animate = !settings.calm;
  const instructionsId = `${id}-instructions`;
  const statusId = `${id}-status`;
  const errorId = `${id}-error`;

  // Used by the map's own listeners (click, drag), which are set up once.
  const place = useEffectEvent((lngLat: maplibregl.LngLat) => onChange(toPosition(lngLat)));
  const initialView = useEffectEvent(() => value);
  const mapStrings = useEffectEvent(() => ({
    'Map.Title': t('map.title'),
    'Marker.Title': t('map.marker'),
    'NavigationControl.ZoomIn': t('map.zoomIn'),
    'NavigationControl.ZoomOut': t('map.zoomOut'),
  }));

  // Create the map. It is created again when the language changes, so its buttons speak that language.
  useEffect(() => {
    const start = initialView();
    const map = new maplibregl.Map({
      container: container.current!,
      style: {
        version: 8,
        sources: {
          streets: {
            type: 'raster',
            tiles: [STREET_TILES],
            tileSize: 256,
            maxzoom: 18,
            attribution: 'Esri, HERE, Garmin, © OpenStreetMap',
          },
        },
        layers: [{ id: 'streets', type: 'raster', source: 'streets' }],
      },
      ...(start ? { center: [start.longitude, start.latitude], zoom: STREET_ZOOM } : { bounds: TUNISIA_BOUNDS }),
      maxBounds: MAX_BOUNDS,
      maxZoom: 19,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
      locale: mapStrings(),
    });
    const side = direction === 'rtl' ? 'left' : 'right';
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), `top-${side}`);
    map.addControl(new maplibregl.AttributionControl({ compact: true }), `bottom-${side}`);
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.on('click', (event) => place(event.lngLat));
    // The map itself tells screen readers how to use it and where the marker is.
    map.getCanvas().setAttribute('aria-describedby', `${instructionsId} ${statusId}`);
    mapRef.current = map;
    return () => {
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [language, direction, instructionsId, statusId]);

  // Keep the marker where the form says it is.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = new maplibregl.Marker({ draggable: true, color: BRAND_COLOUR });
      // A picture, not a button: it does nothing when pressed. Keyboard users move it with the centre button.
      marker.getElement().setAttribute('role', 'img');
      marker.getElement().setAttribute('aria-label', t('map.marker'));
      marker.on('dragend', () => place(marker.getLngLat()));
      markerRef.current = marker;
    }
    markerRef.current.setLngLat([value.longitude, value.latitude]).addTo(map);
  }, [value, language, t]);

  function placeAtCentre() {
    const map = mapRef.current;
    if (map) onChange(toPosition(map.getCenter()));
  }

  function locateMe() {
    setLocationFailed(false);
    if (!('geolocation' in navigator)) {
      setLocationFailed(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const lngLat = new maplibregl.LngLat(coords.longitude, coords.latitude);
        mapRef.current?.jumpTo({ center: lngLat, zoom: STREET_ZOOM });
        onChange(toPosition(lngLat));
      },
      () => {
        setLocating(false);
        setLocationFailed(true);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  // On a first click far away, come closer, so the marker can be put on the right building.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    if (map.getZoom() < 12) {
      map.easeTo({ center: [value.longitude, value.latitude], zoom: STREET_ZOOM, animate });
    }
  }, [value, animate]);

  const status = value
    ? t('map.positionSet', { lat: value.latitude.toFixed(5), lng: value.longitude.toFixed(5) })
    : t('map.noPosition');

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1.5 font-medium text-ink">
        {t('map.legend')}
      </legend>
      <p id={instructionsId} className="text-sm text-ink-muted">
        {t('map.instructions')}
      </p>

      <div
        className={
          'relative h-72 overflow-hidden rounded-xl border-2 sm:h-96 ' +
          (error ? 'border-danger' : 'border-line') +
          ' has-[canvas:focus-visible]:focus-ring [&_canvas]:outline-none'
        }
      >
        {/* MapLibre's own CSS sets the map element to position: relative and wins over Tailwind,
            so the positioning goes on a wrapper and the map just fills it (as in the user app). */}
        <div className="absolute inset-0">
          {/* The map only holds symbols and Latin credits: left to right keeps MapLibre's layout right in Arabic. */}
          <div ref={container} dir="ltr" className="h-full" />
        </div>
        {/* The centre of the map, where "place in the centre" puts the marker. */}
        <Crosshair
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-brand-950 drop-shadow-[0_0_2px_white]"
        />
      </div>

      <p id={statusId} aria-live="polite" className="font-medium text-ink">
        {status}
      </p>
      {error && <FieldMessage id={errorId}>{error}</FieldMessage>}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onPress={placeAtCentre}
          aria-describedby={error ? errorId : undefined}
          data-error-focus={error ? 'true' : undefined}
        >
          <MapPinPlus aria-hidden />
          {t('map.placeAtCenter')}
        </Button>
        <Button variant="secondary" onPress={locateMe} isPending={locating}>
          <LocateFixed aria-hidden />
          {locating ? t('map.locating') : t('map.useMyLocation')}
        </Button>
      </div>
      {locationFailed && (
        <p role="status" className="text-sm text-ink">
          {t('map.locationError')}
        </p>
      )}
    </fieldset>
  );
}

/** Five decimals: about one metre, more than enough to find a door. */
function toPosition({ lng, lat }: maplibregl.LngLat): Position {
  const round = (value: number) => Math.round(value * 100_000) / 100_000;
  return { longitude: round(lng), latitude: round(lat) };
}
