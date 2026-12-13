import { useLayoutEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import type { Place } from '../data/places';
import { categoryLabel } from '../data/category';
import { establishmentQuery } from '../data/queries';
import { useMap } from '../map/MapContext';
import { coveredEdges } from '../map/visibleArea';
import { NeedLevels } from './NeedLevels';
import { PlaceCover, usePlacePhotos } from './PlaceCover';
import { usePlaces } from './PlacesContext';
import { usePreview } from './preview';
import { Rating } from './Rating';
import { usePlaceNavigation } from './usePlaceNavigation';
import { VerifiedTag } from './VerifiedTag';

/** The short preview beside the marker under the pointer or with the keyboard focus. A tap opens the place instead. */
export function PlacePreview() {
  const { places, selectedId } = usePlaces();
  const { preview } = usePreview();
  const place = preview?.from === 'map' && preview.id !== selectedId ? places.find((p) => p.id === preview.id) : undefined;
  return place ? <PreviewCard key={place.id} place={place} /> : null;
}

const PIN_HEIGHT = 58;
const GAP = 8;

function PreviewCard({ place }: { place: Place }) {
  const { t } = useTranslation();
  const { map } = useMap();
  const { show, hide, hideNow } = usePreview();
  const { openPlace } = usePlaceNavigation();
  const { data } = useQuery(establishmentQuery(place.id));
  const [photo] = usePlacePhotos(place.id);
  const card = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  // Above the marker, or under it when there is no room, and never outside what is visible of the map.
  useLayoutEffect(() => {
    if (!map) return;
    const locate = () => {
      const size = card.current?.getBoundingClientRect();
      if (!size) return;
      const area = map.getContainer().getBoundingClientRect();
      const edges = coveredEdges(map);
      const point = map.project([place.position.longitude, place.position.latitude]);
      const above = point.y - PIN_HEIGHT - GAP - size.height;
      const top = above >= edges.top + 4 ? above : point.y + GAP;
      const most = area.width - edges.right - size.width - 12;
      setPosition({
        left: Math.max(edges.left + 12, Math.min(point.x - size.width / 2, most)),
        top: Math.min(top, area.height - edges.bottom - size.height - 12),
      });
    };
    locate();
    map.on('move', locate);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(locate);
    if (card.current) observer?.observe(card.current);
    return () => { map.off('move', locate); observer?.disconnect(); };
  }, [map, place]);

  return (
    // Everything here is also in the marker's name or in the panel, so a screen reader does not hear it twice.
    <div
      ref={card} aria-hidden data-preview
      onPointerEnter={() => show(place.id, 'map')} onPointerLeave={hide}
      onClick={() => { hideNow(); openPlace(place.id, { from: 'marker' }); }}
      style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}
      className="pointer-events-auto absolute z-4 w-72 max-w-[calc(100vw-24px)] cursor-pointer overflow-hidden rounded-2xl bg-surface text-ink shadow-float short:flex"
    >
      <PlaceCover place={place} photo={photo} className="h-32 short:h-auto short:w-20 short:shrink-0" />
      <div className="grid gap-1.5 p-3.5 short:p-2.5">
        <p dir="auto" className="text-base leading-snug font-bold">{place.name}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating details={data} />
          <VerifiedTag verified={place.verified} />
        </p>
        <p dir="auto" className="text-sm text-ink-muted">{categoryLabel(t, place.category)} · {data?.address ?? place.city}</p>
        <NeedLevels place={place} className="short:hidden" />
        {place.is_sample && <p className="text-xs text-ink-muted">{t('place.sample')}</p>}
      </div>
    </div>
  );
}
