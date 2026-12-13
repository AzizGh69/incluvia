import { BadgeCheck, Store } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';

/** "Vérifié", only after a visit on site. Any other place says that the business listed it, and that nobody checked it. */
export function VerifiedTag({ verified, className }: { verified: boolean; className?: string }) {
  const { t } = useTranslation();
  const Icon = verified ? BadgeCheck : Store;
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm font-semibold', verified ? 'text-accent' : 'text-listed-ink', className)}>
      <Icon aria-hidden className="size-4.5 shrink-0" />{t(verified ? 'status.verified' : 'status.listed')}
    </span>
  );
}
