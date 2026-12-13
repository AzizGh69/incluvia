import { TicketPercent } from 'lucide-react';
import { useDateFormat, useTranslation } from '@dauphine-ey/i18n';
import type { PromoCode } from '../api/types';

/** The promo codes valid today, as the API sends them. Nothing is shown when there are none. */
export function PromoSection({ codes }: { codes: PromoCode[] }) {
  const { t } = useTranslation();
  // Validity dates are calendar days, so they are read in UTC to keep the same day everywhere.
  const formatDate = useDateFormat({ dateStyle: 'long', timeZone: 'UTC' });
  if (codes.length === 0) return null;

  return (
    <section aria-labelledby="promo-title">
      <h4 id="promo-title" className="mb-3 text-lg font-semibold">{t('promoSection.title')}</h4>
      <ul className="grid gap-3">
        {codes.map((promo) => (
          <li key={promo.id} className="flex items-start gap-3 rounded-2xl border-2 border-dashed border-brand-700 bg-surface p-4">
            <TicketPercent aria-hidden className="mt-0.5 size-6 shrink-0 text-brand-700" />
            <div>
              <p dir="ltr" className="w-fit font-mono text-lg font-bold tracking-wide">{promo.code}</p>
              <p dir="auto">{promo.description}</p>
              <p className="text-sm text-ink-muted">
                {promo.valid_until ? t('promoSection.until', { date: formatDate(new Date(promo.valid_until)) }) : t('promoSection.noEnd')}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
