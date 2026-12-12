import { useMemo } from 'react';
import { TicketPercent } from 'lucide-react';
import { LOCALE_TAGS, useUi } from '@dauphine-ey/ui';
import type { PromoCode } from '../api/types';
import { TEXTS } from '../texts';

/** The promo codes valid today, as the API sends them. Nothing is shown when there are none. */
export function PromoSection({ codes }: { codes: PromoCode[] }) {
  const { locale } = useUi();
  const dates = useMemo(() => new Intl.DateTimeFormat(LOCALE_TAGS[locale], { dateStyle: 'long', timeZone: 'UTC' }), [locale]);
  if (codes.length === 0) return null;

  return (
    <section aria-labelledby="promo-title">
      <h2 id="promo-title" className="mb-3 text-xl font-semibold">{TEXTS.promoSection.title}</h2>
      <ul className="grid gap-3">
        {codes.map((promo) => (
          <li key={promo.id} className="flex items-start gap-3 rounded-2xl border-2 border-dashed border-brand-700 bg-surface p-4">
            <TicketPercent aria-hidden className="mt-0.5 size-6 shrink-0 text-brand-700" />
            <div>
              <p dir="ltr" className="w-fit font-mono text-lg font-bold tracking-wide">{promo.code}</p>
              <p>{promo.description}</p>
              <p className="text-sm text-ink-muted">
                {promo.valid_until ? TEXTS.promoSection.until(dates.format(new Date(promo.valid_until))) : TEXTS.promoSection.noEnd}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
