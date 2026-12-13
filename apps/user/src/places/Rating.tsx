import { Star } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import type { PlaceDetails } from '../data/places';

/** The visitors' rating, with the number of reviews. It is an opinion, kept apart from the accessibility assessment. */
export function Rating({ details }: { details: Pick<PlaceDetails, 'average_stars' | 'review_count'> | undefined }) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  if (!details) return null;
  if (details.average_stars === null) return <span className="text-sm text-ink-muted">{t('reviewsSection.noneShort')}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star aria-hidden className="size-4 fill-star text-star" />
      <span className="sr-only">{t('reviewsSection.average')}</span>
      <span className="font-bold">{formatNumber(details.average_stars)}</span>
      <span className="text-ink-muted">({t('reviewsSection.count', { count: details.review_count, n: formatNumber(details.review_count) })})</span>
    </span>
  );
}
