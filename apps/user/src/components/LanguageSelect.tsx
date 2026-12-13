import { useId } from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGES, LANGUAGE_NAMES, isUiLocale, useLanguage, useTranslation } from '@dauphine-ey/i18n';

/**
 * Interface language. Each language is written in itself (Français, العربية, English), so a person finds
 * theirs whatever the interface shows, and the globe marks the control in every language.
 * The choice stays in this device's localStorage only.
 */
export function LanguageSelect() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const id = useId();
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <label htmlFor={id} className="shrink-0">
        <Globe aria-hidden className="size-5" />
        <span className="sr-only">{t('language.label')}</span>
      </label>
      <select
        id={id} value={language}
        onChange={(e) => { if (isUiLocale(e.target.value)) setLanguage(e.target.value); }}
        className="h-11 min-w-0 cursor-pointer rounded-2xl border border-line bg-surface ps-2.5 pe-1 text-base text-ink"
      >
        {LANGUAGES.map((code) => (
          <option key={code} value={code} lang={code}>{LANGUAGE_NAMES[code]}</option>
        ))}
      </select>
    </div>
  );
}
