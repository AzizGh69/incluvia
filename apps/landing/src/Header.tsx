import { useId } from 'react';
import { Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { Globe, SlidersHorizontal } from 'lucide-react';
import { LANGUAGES, LANGUAGE_NAMES, isUiLocale, useLanguage, useTranslation } from '@dauphine-ey/i18n';
import { Button, ComfortPanel, Logo, useComfortSettings } from '@dauphine-ey/ui';
import { LOG_IN_URL, SITE_NAME } from './site';

export function Header() {
  const { t } = useTranslation();
  return (
    <header className="border-b border-line-subtle bg-surface">
      <a
        href="#contenu"
        className="sr-only rounded-xl bg-surface px-4 py-2 font-medium text-brand-800 shadow-lg focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:focus-ring"
      >
        {t('header.skip')}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 max-sm:gap-x-2">
        <p className="me-auto"><Logo alt={SITE_NAME} className="h-11" /></p>
        <a
          href={LOG_IN_URL}
          className="flex min-h-11 items-center rounded-xl px-3 font-medium text-brand-700 hover:bg-brand-50 focus-visible:focus-ring max-md:hidden"
        >
          {t('header.business')}
        </a>
        <LanguageSelect />
        <DisplaySettings />
      </div>
    </header>
  );
}

/** Each language is written in itself, so a person finds theirs whatever the page shows. */
function LanguageSelect() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const id = useId();
  return (
    <div className="flex items-center gap-1.5 text-brand-700">
      <label htmlFor={id}>
        <Globe aria-hidden className="size-5 max-sm:hidden" />
        <span className="sr-only">{t('header.language')}</span>
      </label>
      <select
        id={id}
        value={language}
        onChange={(event) => { if (isUiLocale(event.target.value)) setLanguage(event.target.value); }}
        className="h-11 cursor-pointer rounded-xl border border-line bg-surface px-2 text-ink focus-visible:focus-ring"
      >
        {LANGUAGES.map((code) => (
          <option key={code} value={code} lang={code}>{LANGUAGE_NAMES[code]}</option>
        ))}
      </select>
    </div>
  );
}

/** Calm mode, text size and spacing, kept on this device only. */
function DisplaySettings() {
  const { t } = useTranslation();
  const [comfort, setComfort] = useComfortSettings();
  return (
    <DialogTrigger>
      <Button variant="ghost" className="max-sm:px-2">
        <SlidersHorizontal aria-hidden />
        {t('header.display')}
      </Button>
      <Popover
        placement="bottom end"
        className="w-[min(26rem,calc(100vw-2rem))] overflow-auto rounded-2xl bg-surface shadow-lg ring-1 ring-line-subtle"
      >
        <Dialog aria-label={t('header.display')} className="outline-none">
          <ComfortPanel value={comfort} onChange={setComfort} className="border-0" />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
