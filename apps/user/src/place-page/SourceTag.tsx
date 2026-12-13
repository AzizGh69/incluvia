import { BadgeCheck, Store, Users, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';

/** Where an information comes from. The three never look the same, and it is always said in words. */
export type Source = 'verified' | 'business' | 'visitors';

const LOOK: Record<Source, { icon: LucideIcon; style: string }> = {
  verified: { icon: BadgeCheck, style: 'bg-accent-soft text-accent-ink' },
  business: { icon: Store, style: 'bg-listed-soft text-listed-ink' },
  visitors: { icon: Users, style: 'bg-visitors-soft text-visitors-ink' },
};

export function SourceTag({ source, className }: { source: Source; className?: string }) {
  const { t } = useTranslation();
  const { icon: Icon, style } = LOOK[source];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold', style, className)}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {t(`source.${source}`)}
    </span>
  );
}
