import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import * as maplibregl from 'maplibre-gl';
import { ScoreMarker, cx } from '@dauphine-ey/ui';
import { useMap } from '../map/MapContext';
import { useTranslation } from '@dauphine-ey/i18n';
import { usePlaces } from './PlacesContext';
import { rememberOpener } from './returnTo';

/**
 * One MapLibre HTML marker per place, each a real button (ScoreMarker from packages/ui) that the
 * keyboard reaches. The marker shows the number of the chosen score, and its colour is only an extra cue.
 */
export function PlaceMarkers() {
  const { t } = useTranslation();
  const { map } = useMap();
  const { places, need, highlightedIds, selectedId, selectPlace } = usePlaces();
  const navigate = useNavigate();
  const { key } = useLocation();
  // Portals keep React context, so the markers still get the UiProvider's language and texts.
  const [holders, setHolders] = useState<Record<string, HTMLElement>>({});

  useEffect(() => {
    if (!map) return;
    const created = places.map((place) => {
      const holder = document.createElement('div');
      holder.dataset.placeId = place.id; // Lets the place card give focus back to its marker.
      const marker = new maplibregl.Marker({ element: holder, anchor: 'center' })
        .setLngLat([place.position.longitude, place.position.latitude])
        .addTo(map);
      // MapLibre makes the holder a "button" named "Map marker"; the real button is inside it.
      holder.removeAttribute('role');
      holder.removeAttribute('aria-label');
      return { id: place.id, holder, marker };
    });
    setHolders(Object.fromEntries(created.map((m) => [m.id, m.holder])));
    return () => {
      created.forEach((m) => m.marker.remove());
      setHolders({});
    };
  }, [map, places]);

  // The open place is drawn above its neighbours.
  useEffect(() => {
    Object.entries(holders).forEach(([id, holder]) => { holder.style.zIndex = id === selectedId ? '2' : ''; });
  }, [holders, selectedId]);

  return places.map((place) => {
    const holder = holders[place.id];
    if (!holder) return null;
    const dimmed = highlightedIds !== null && !highlightedIds.includes(place.id);
    const selected = place.id === selectedId;
    return createPortal(
      <span className={cx('block transition-transform motion-reduce:transition-none', selected && 'scale-125', dimmed && 'opacity-40')}>
        <ScoreMarker
          score={place.scores[need]} need={need}
          name={t('place.label', { name: place.name, category: place.category })}
          // Opens the establishment page; the place stays selected for when the person comes back.
          onPress={() => {
            selectPlace(place.id);
            rememberOpener(key, { placeId: place.id, from: 'marker' });
            void navigate(`/place/${place.id}`);
          }}
          // 44 px target, above the shared marker's 36 px height.
          className="min-h-11 min-w-11 justify-center"
        />
      </span>,
      holder,
      place.id,
    );
  });
}
