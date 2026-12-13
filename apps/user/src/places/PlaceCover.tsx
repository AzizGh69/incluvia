import { useId } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';
import { categoryLook } from '../data/categoryLook';
import type { Place } from '../data/places';
import { reviewsQuery } from '../data/queries';

export interface PlacePhoto { url: string; author: string }

/** Free photos that only illustrate the fictional places of the demo (assets/illustrations/README.md). Never used for a real place. */
const ILLUSTRATIONS = Object.entries(import.meta.glob<string>('../assets/illustrations/*.webp', { eager: true, query: '?url', import: 'default' }));

/** The same picture every time for the same sample place. */
export function illustrationPhoto(place: Pick<Place, 'id' | 'category' | 'is_sample'>): string | undefined {
  if (!place.is_sample) return undefined;
  const fitting = ILLUSTRATIONS.filter(([path]) => path.includes(`/${place.category}-`));
  const number = [...place.id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  return fitting[number % fitting.length]?.[1];
}

/** The photos that visitors joined to their reviews: the only real pictures of a place that the app has. */
export function usePlacePhotos(id: string): PlacePhoto[] {
  const { data } = useInfiniteQuery(reviewsQuery(id));
  return (data?.pages ?? []).flatMap((page) => page.items)
    .flatMap((review) => (review.image_url ? [{ url: review.image_url, author: review.author_name }] : []));
}

/**
 * The picture at the top of a place: a visitor's photo when there is one, else a drawing for its kind of place.
 * A sample place can show an illustration photo instead, which the page around it must call so.
 */
export function PlaceCover({ place, photo, className }: { place: Pick<Place, 'id' | 'category' | 'is_sample'>; photo?: PlacePhoto; className?: string }) {
  const { t } = useTranslation();
  if (photo) {
    return <img src={photo.url} alt={t('reviewsSection.imageAlt', { name: photo.author })} className={cx('w-full object-cover', className)} />;
  }
  const illustration = illustrationPhoto(place);
  if (illustration) return <img src={illustration} alt="" loading="lazy" className={cx('w-full object-cover', className)} />;
  return <Illustration category={place.category} className={className} />;
}

/** Star-and-cross tiles, like those of Tunisian courtyards, with the icon of the category. */
export function Illustration({ category, className }: { category: string; className?: string }) {
  const id = useId();
  const { icon: Icon, from, to } = categoryLook(category);
  return (
    <div aria-hidden className={cx('relative isolate grid w-full place-items-center overflow-hidden text-white', className)} style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
      <svg className="absolute inset-0 -z-1 size-full opacity-20" focusable="false">
        <defs>
          <pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#fff" strokeWidth="1.5">
              <path d="M24 6l5.3 5.3H37v7.6L42 24l-5 5.1v7.6h-7.7L24 42l-5.3-5.3H11v-7.6L6 24l5-5.1v-7.6h7.7z" />
              <circle cx="24" cy="24" r="6" />
              <path d="M24 0v6M24 42v6M0 24h6M42 24h6" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      <span className="grid size-16 max-h-[60%] max-w-[60%] place-items-center rounded-full bg-white/22 ring-1 ring-white/45">
        <Icon className="size-1/2" strokeWidth={1.75} />
      </span>
    </div>
  );
}
