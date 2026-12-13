import { useEffect } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Check, Star } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';
import { categoryLabel } from '../data/category';
import { categoryLook } from '../data/categoryLook';
import type { Place } from '../data/places';
import { usePlaces } from './PlacesContext';
import { usePreview } from './preview';
import { usePlaceNavigation } from './usePlaceNavigation';

/**
 * A place on the map: a pin with the icon and the colour of its kind, and a tick when it was verified on site. A place
 * only listed by its business has a white pin, without a tick. A star marks the person's best matches.
 * Under the pointer or with the focus a preview shows. Pressing it opens its panel beside the map.
 */
export function PlaceMarker({ place, named }: { place: Place; named: boolean }) {
  const { t } = useTranslation();
  const { highlightedIds, selectedId, matches } = usePlaces();
  const { preview, show, hide, hideNow } = usePreview();
  const { openPlace } = usePlaceNavigation();
  // A group can take the marker while its preview is open.
  useEffect(() => () => hideNow(place.id), [hideNow, place.id]);
  const selected = place.id === selectedId;
  const strong = selected || preview?.id === place.id;
  const highlighted = highlightedIds?.includes(place.id) ?? false;
  const dimmed = highlightedIds !== null && !highlighted && !strong;
  const matched = highlightedIds === null && matches.some((p) => p.id === place.id);
  const { icon: Icon, from } = categoryLook(place.category);
  const label = [
    t('place.label', { name: place.name, category: categoryLabel(t, place.category) }),
    t(place.verified ? 'status.verified' : 'status.listed'),
    ...(matched ? [t('match.badge')] : []),
  ].join(', ');

  return (
    <div className={cx('relative', dimmed && 'opacity-40')}>
      <AriaButton
        aria-label={label} aria-current={selected || undefined}
        onPress={() => { hideNow(); openPlace(place.id, { from: 'marker' }); }}
        onHoverStart={() => { if (!selected) show(place.id, 'map'); }}
        onHoverEnd={hide}
        onFocus={(event) => { if (!selected && event.target.matches(':focus-visible')) show(place.id, 'map'); }}
        onBlur={hide}
        className={cx(
          'place-pin relative block h-13 w-11 cursor-pointer rounded-t-full rounded-b-[40%] origin-bottom transition-[scale] duration-150 motion-reduce:transition-none',
          selected ? 'scale-130' : strong || highlighted ? 'scale-115' : '',
        )}
      >
        <svg aria-hidden viewBox="0 0 44 52" className="absolute inset-0 size-full">
          <path
            d="M22 1.500C10.700 1.500 2 10 2 21c0 12.500 13 22.500 18 28.600a2.600 2.600 0 0 0 4 0C29 43.500 42 33.500 42 21 42 10 33.300 1.500 22 1.500z"
            fill={selected ? '#4f3a80' : place.verified ? from : '#fff'} stroke={place.verified || selected ? '#fff' : from} strokeWidth="2.500"
          />
        </svg>
        <Icon aria-hidden className="absolute top-[11px] left-[11px] size-5.5" strokeWidth={2.1} color={place.verified || selected ? '#fff' : from} />
        {place.verified && (
          <span aria-hidden className="absolute -top-1 -right-1.5 grid size-5.5 place-items-center rounded-full border-2 border-white bg-[#7050ae] text-white">
            <Check className="size-3.5" strokeWidth={3.500} />
          </span>
        )}
        {matched && (
          <span aria-hidden className="absolute -top-1 -left-1.5 grid size-5.5 place-items-center rounded-full border-2 border-white bg-[#fcb316] text-[#3a1657]">
            <Star className="size-3.5 fill-current" />
          </span>
        )}
      </AriaButton>
      {named && !strong && (
        <span aria-hidden dir="auto" className="place-name pointer-events-none absolute top-[calc(100%+2px)] left-1/2 line-clamp-2 w-max max-w-32 -translate-x-1/2 text-center text-[0.8125rem] leading-tight font-semibold">
          {place.name}
        </span>
      )}
    </div>
  );
}
