import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';
import { setPreferencesOpen } from './preferencesOpen';

const LOOK = {
  bar: 'h-11 rounded-2xl border border-line bg-surface px-3 text-ink hover:bg-canvas',
  solid: 'min-h-11 rounded-2xl bg-fill px-4 text-on-fill hover:bg-fill-strong',
  text: 'min-h-11 rounded-xl px-2 text-sm text-accent underline underline-offset-4 hover:bg-canvas',
};

/** Opens the preferences: needs, area, kinds of places, map style and display. */
export function PreferencesButton({ variant }: { variant: keyof typeof LOOK }) {
  const { t } = useTranslation();
  return (
    <button
      type="button" data-preferences-button={variant === 'bar' ? '' : undefined} onClick={() => setPreferencesOpen(true)} title={t('preferences.button')}
      className={cx('inline-flex shrink-0 cursor-pointer items-center gap-2 font-semibold', LOOK[variant])}
    >
      {variant !== 'text' && <SlidersHorizontal aria-hidden className="size-5 shrink-0" />}
      <span className={variant === 'bar' ? 'max-sm:sr-only lg:@max-[54rem]:sr-only' : ''}>{t(variant === 'text' ? 'preferences.edit' : 'preferences.button')}</span>
    </button>
  );
}
