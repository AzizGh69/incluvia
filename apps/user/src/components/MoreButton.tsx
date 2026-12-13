import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';

/** "See more", which opens the rest of one part where it is. `about` says of what, for screen readers. */
export function MoreButton({ open, onToggle, about, className }: { open: boolean; onToggle: () => void; about: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <button
      type="button" aria-expanded={open} onClick={onToggle}
      className={cx('inline-flex min-h-11 w-fit cursor-pointer items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent hover:bg-accent-soft', className)}
    >
      {t(open ? 'more.less' : 'more.more')}<span className="sr-only"> : {about}</span>
      <ChevronDown aria-hidden className={cx('size-4 transition-transform duration-200', open && 'rotate-180')} />
    </button>
  );
}
