import { Link, useLocation } from 'react-router';
import { PanelLeft, TriangleAlert } from 'lucide-react';
import { textDirection, useTranslation } from '@dauphine-ey/i18n';
import type { RecommendedPlace } from '../api/types';
import { categoryLabel } from '../data/category';
import type { Place } from '../data/places';
import { NeedLevels } from '../places/NeedLevels';
import { PlaceCover } from '../places/PlaceCover';
import { PlaceMore } from '../places/PlaceMore';
import { usePreview } from '../places/preview';
import { rememberOpener } from '../places/returnTo';
import { VerifiedTag } from '../places/VerifiedTag';

interface Item { place: Place; reasons?: string[]; barriers?: string[] }

/** The places that the AI's answer is about. The API only knows places that were visited. */
export function RecommendedPlaces({ places, headingId, titled }: { places: RecommendedPlace[]; headingId: string; titled?: boolean }) {
  return <PlaceCards headingId={headingId} titled={titled} items={places.map(({ establishment, reasons, barriers }) => ({ place: { ...establishment, verified: true }, reasons, barriers }))} />;
}

/** In the conversation of the bar: the places themselves are beside the map. */
export function PlacesAside() {
  const { t } = useTranslation();
  return <p className="mt-1 flex items-start gap-1.5 text-sm font-medium whitespace-normal"><PanelLeft aria-hidden className="mt-0.5 size-4 shrink-0 rtl:-scale-x-100" />{t('assistant.places.aside')}</p>;
}

/**
 * The places behind an answer: picture, name, the assessment of each need (CONTEXT.md 5.3), the reasons and, always when
 * there are any, the barriers (8.9). Each card opens the place, and points to it on the map under the pointer or the focus.
 */
export function PlaceCards({ items, headingId, titled = true }: { items: Item[]; headingId: string; titled?: boolean }) {
  const { t } = useTranslation();
  const { key } = useLocation();
  const { show, hide } = usePreview();
  return (
    <section aria-labelledby={headingId} className="mt-1 whitespace-normal">
      <h3 id={headingId} className={titled ? 'mb-2 text-sm font-semibold' : 'sr-only'}>{t('assistant.places.title')}</h3>
      <ul className="grid gap-2">
        {items.map(({ place, reasons = [], barriers = [] }) => (
          <li
            key={place.id} onPointerEnter={() => show(place.id, 'list')} onPointerLeave={hide} onFocus={() => show(place.id, 'list')} onBlur={hide}
            className="relative rounded-2xl border border-line-subtle bg-surface p-2 text-ink hover:border-accent"
          >
            <div className="flex gap-2.5">
              <PlaceCover place={place} className="min-h-20 !w-20 shrink-0 self-stretch rounded-xl" />
              <div className="grid min-w-0 flex-1 content-start gap-1">
                <h4 className="leading-snug font-bold">
                  {/* The link covers the whole card, so the card is one large target. */}
                  <Link
                    to={`/place/${place.id}`} dir="auto"
                    onClick={() => rememberOpener(key, { placeId: place.id, from: 'card' })}
                    className="card-link after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:outline-none focus-visible:after:focus-ring"
                  >
                    {place.name}
                  </Link>
                </h4>
                <p className="text-sm text-ink-muted" dir="auto">{categoryLabel(t, place.category)} · {place.city}</p>
                {/* On one line where there is room. */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><VerifiedTag verified={place.verified} /><NeedLevels place={place} /></div>
              </div>
            </div>
            {barriers.length > 0 && (
              <div className="mt-2 rounded-xl bg-bad-soft p-2.5 text-bad-ink">
                <h5 className="flex items-center gap-1.5 text-sm font-semibold"><TriangleAlert aria-hidden className="size-4 shrink-0" />{t('assistant.places.barriers')}</h5>
                <ul className="mt-1 list-disc ps-5 text-sm">{barriers.map((barrier) => <li key={barrier} dir={textDirection(barrier)}>{barrier}</li>)}</ul>
              </div>
            )}
            {reasons.length > 0 && (
              <>
                <h5 className="mt-2 text-sm font-semibold">{t('assistant.places.reasons')}</h5>
                <ul className="mt-1 list-disc ps-5 text-sm">{reasons.map((reason) => <li key={reason} dir={textDirection(reason)}>{reason}</li>)}</ul>
              </>
            )}
            <PlaceMore place={place} />
          </li>
        ))}
      </ul>
    </section>
  );
}
