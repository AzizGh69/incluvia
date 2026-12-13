import { CircleHelp, Contrast, Check, Minus, X, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';
import type { ItemStatus } from '../data/dimensions';

const LOOK: Record<ItemStatus, { icon: LucideIcon; style: string }> = {
  yes: { icon: Check, style: 'bg-good-soft text-good-ink' }, partly: { icon: Contrast, style: 'bg-partly-soft text-partly-ink' },
  no: { icon: X, style: 'bg-bad-soft text-bad-ink' }, none: { icon: Minus, style: 'bg-canvas text-ink-muted' }, unknown: { icon: CircleHelp, style: 'bg-canvas text-ink-muted' },
};

/** The status as one sign: each has its own shape, not only its colour (WCAG 1.4.1). The word is in a tooltip and for screen readers. */
export function StatusIcon({ status, silent = false }: { status: ItemStatus; silent?: boolean }) {
  const { t } = useTranslation();
  const { icon: Icon, style } = LOOK[status];
  const word = t(`access.status.${status}`);
  return (
    <span title={silent ? undefined : word} className={cx('inline-grid size-6 shrink-0 place-items-center rounded-full', style)}>
      <Icon aria-hidden className="size-4" strokeWidth={3} />{!silent && <span className="sr-only">{word}</span>}
    </span>
  );
}

/** What the signs mean, once above them. */
export function StatusKey() {
  const { t } = useTranslation();
  return (
    <ul aria-label={t('legend.button')} className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-muted">
      {(['yes', 'partly', 'no', 'unknown'] as const).map((status) => <li key={status} className="inline-flex items-center gap-1.5"><StatusIcon status={status} silent />{t(`access.status.${status}`)}</li>)}
    </ul>
  );
}
