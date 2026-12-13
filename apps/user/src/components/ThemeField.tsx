import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx } from '@dauphine-ey/ui';
import { THEMES, useTheme } from '../comfort';

const ICONS = { light: Sun, dark: Moon, auto: SunMoon };

/** Light, dark, or as the device. */
export function ThemeField({ name }: { name: string }) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{t('theme.title')}</legend>
      <div className="grid grid-cols-3 gap-2 max-[22rem]:grid-cols-1">
        {THEMES.map((choice) => {
          const Icon = ICONS[choice];
          return (
            <label key={choice} className={cx('grid min-h-16 cursor-pointer place-items-center content-center gap-1 rounded-2xl border-2 p-2 text-center text-sm font-semibold transition-colors has-focus-visible:focus-ring', theme === choice ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line-subtle hover:bg-canvas')}>
              <input type="radio" name={name} checked={theme === choice} onChange={() => setTheme(choice)} className="sr-only" />
              <Icon aria-hidden className="size-5" />{t(`theme.${choice}`)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** One press between light and dark, in the bar. */
export function ThemeButton() {
  const { t } = useTranslation();
  const { dark, setTheme } = useTheme();
  const label = t(dark ? 'theme.toLight' : 'theme.toDark');
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" aria-label={label} title={label} onClick={() => setTheme(dark ? 'light' : 'dark')} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-surface text-ink hover:bg-canvas">
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
