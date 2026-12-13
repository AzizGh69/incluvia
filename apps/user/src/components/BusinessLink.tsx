import { ExternalLink, Store } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';

/** The business app is separate: registration, the request for a visit, the report and the reviews are there. */
const BUSINESS_URL = (import.meta.env.VITE_BUSINESS_URL as string | undefined) || 'http://localhost:5182';

/** "Vous avez un établissement ?": a quiet way to the business app's registration. */
export function BusinessLink({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <a href={`${BUSINESS_URL}/inscription`} target="_blank" rel="noreferrer" className={cx('inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink-muted hover:bg-canvas hover:text-ink', className)}>
      <Store aria-hidden className="size-4.5 shrink-0" />
      <span>{t('business.question')} <span className="sr-only">{t('business.newTab')}</span></span>
      <ExternalLink aria-hidden className="size-3.5 shrink-0" />
    </a>
  );
}
