import { Link, useLocation } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { textDirection, useTranslation } from '@dauphine-ey/i18n';
import { categoryLabel } from '../data/category';
import { ScoreSummary } from '@dauphine-ey/ui';
import type { RecommendedPlace } from '../api/types';
import { NEEDS } from '../data/scores';
import { rememberOpener } from '../places/returnTo';

/**
 * The places behind an answer: name, the overall score with the three need scores (CONTEXT.md 5.3),
 * the reasons and, always when there are any, the barriers (8.9). Each card opens the place's page,
 * so the same information is there without the map.
 */
export function RecommendedPlaces({ places, headingId }: { places: RecommendedPlace[]; headingId: string }) {
  const { t } = useTranslation();
  const { key } = useLocation();
  return (
    <section aria-labelledby={headingId} className="mt-3 whitespace-normal">
      <h3 id={headingId} className="mb-2 text-sm font-semibold">{t('assistant.places.title')}</h3>
      <ul className="grid gap-3">
        {places.map(({ establishment: place, reasons, barriers }) => (
          <li key={place.id} className="relative rounded-xl border border-line bg-surface p-3 text-ink hover:border-brand-700">
            <h4 className="font-semibold">
              {/* The link covers the whole card, so the card is one large target. */}
              <Link
                to={`/place/${place.id}`} dir="auto"
                onClick={() => rememberOpener(key, { placeId: place.id, from: 'card' })}
                className="inline-flex min-h-11 items-center underline underline-offset-2 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:focus-ring"
              >
                {place.name}
              </Link>
            </h4>
            <p className="mb-2 text-sm text-ink-muted" dir="auto">{categoryLabel(t, place.category)} · {place.city}</p>
            {place.is_sample && (
              <p className="mb-2 inline-block rounded-md bg-canvas px-2 py-0.5 text-xs font-medium text-ink-muted">{t('place.sample')}</p>
            )}
            <ScoreSummary
              className="[&_ul]:grid-cols-1"
              overall={place.scores.overall}
              needs={Object.fromEntries(NEEDS.map((n) => [n, place.scores[n]])) as Record<(typeof NEEDS)[number], number>}
            />
            {barriers.length > 0 && (
              <div className="mt-3 rounded-lg border-2 border-danger bg-surface p-2.5">
                <h5 className="flex items-center gap-1.5 text-sm font-semibold text-danger">
                  <TriangleAlert aria-hidden className="size-4 shrink-0" />
                  {t('assistant.places.barriers')}
                </h5>
                <ul className="mt-1 list-disc ps-5 text-sm">
                  {barriers.map((barrier) => <li key={barrier} dir={textDirection(barrier)}>{barrier}</li>)}
                </ul>
              </div>
            )}
            {reasons.length > 0 && (
              <>
                <h5 className="mt-3 text-sm font-semibold">{t('assistant.places.reasons')}</h5>
                <ul className="mt-1 list-disc ps-5 text-sm">
                  {reasons.map((reason) => <li key={reason} dir={textDirection(reason)}>{reason}</li>)}
                </ul>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
