import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { NeedIcon, StarRating, useUi } from '@dauphine-ey/ui';
import { MoreButton } from '../components/MoreButton';
import { isSampleListing } from '../data/establishments';
import { itemFindings } from '../data/dimensions';
import type { Place } from '../data/places';
import { establishmentQuery, reviewsQuery } from '../data/queries';
import { NEEDS } from '../data/scores';
import { StatusIcon } from './StatusIcon';

/** "See more" on a card: what was checked and the latest review, without opening the place. Read only when asked for. */
export function PlaceMore({ place }: { place: Place }) {
  const [open, setOpen] = useState(false);
  return (
    // Above the link that covers the card.
    <div className="relative z-1 col-span-full">
      <MoreButton open={open} onToggle={() => setOpen(!open)} about={place.name} />
      {open && <More place={place} />}
    </div>
  );
}

function More({ place }: { place: Place }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { data } = useQuery(establishmentQuery(place.id));
  const reviews = useInfiniteQuery({ ...reviewsQuery(place.id), enabled: !isSampleListing(place.id) });
  if (!data) return <p role="status" className="px-2 text-sm text-ink-muted">{t('page.loading')}</p>;
  const latest = reviews.data?.pages[0]?.items.find((review) => review.comment);
  const checked = NEEDS.map((need) => ({ need, items: itemFindings(need, data.criteria).filter((item) => item.status !== 'unknown' && item.status !== 'none') })).filter(({ items }) => items.length > 0);
  return (
    <div className="reveal grid gap-2.5 px-2 pb-2 text-sm">
      {!place.verified && <p className="text-ink-muted">{t('status.listedNote')}</p>}
      {checked.map(({ need, items }) => (
        <div key={need} className="flex gap-2">
          <NeedIcon need={need} className="mt-0.5 size-5 shrink-0 text-accent" />
          <ul aria-label={strings.needs[need]} className="flex flex-wrap gap-x-3 gap-y-1">
            {items.map((item) => <li key={item.id} className="inline-flex items-center gap-1"><StatusIcon status={item.status} />{t(`access.items.${item.id}` as 'access.items.entrance')}</li>)}
          </ul>
        </div>
      ))}
      <p className="flex items-start gap-2"><MapPin aria-hidden className="size-5 shrink-0 text-accent" /><span dir="auto">{data.address}</span></p>
      {latest && (
        <figure className="rounded-xl bg-canvas p-2.5">
          <figcaption className="flex flex-wrap items-center gap-x-2"><bdi className="font-semibold">{latest.author_name}</bdi><StarRating value={latest.stars} showValue={false} /></figcaption>
          <blockquote dir="auto" className="mt-1 line-clamp-3">{latest.comment}</blockquote>
        </figure>
      )}
    </div>
  );
}
