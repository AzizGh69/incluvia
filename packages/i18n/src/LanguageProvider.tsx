import { useCallback, useMemo, type ReactNode } from 'react';
import type { i18n } from 'i18next';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { LOCALE_TAGS, UiProvider, directionOf, type UiLocale } from '@dauphine-ey/ui';
import { DEFAULT_LANGUAGE, saveLanguage, toUiLocale } from './languages';

/**
 * Gives the app its language, and the same one to the shared components of packages/ui (Hiba's
 * UiProvider), so they change language together. Put it once around the app.
 */
export function LanguageProvider({ i18n, children }: { i18n: i18n; children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <SharedComponentsLanguage>{children}</SharedComponentsLanguage>
    </I18nextProvider>
  );
}

function SharedComponentsLanguage({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  return <UiProvider locale={language}>{children}</UiProvider>;
}

export interface LanguageState {
  language: UiLocale;
  dir: 'ltr' | 'rtl';
  /** Full locale tag for Intl, such as "ar-TN" (LOCALE_TAGS of packages/ui). */
  tag: string;
  /** Changes the language everywhere and keeps the choice on this device. */
  setLanguage: (language: UiLocale) => void;
}

export function useLanguage(): LanguageState {
  const { i18n } = useTranslation();
  const language = toUiLocale(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LANGUAGE;
  const setLanguage = useCallback((next: UiLocale) => {
    saveLanguage(next);
    void i18n.changeLanguage(next);
  }, [i18n]);
  return useMemo(
    () => ({ language, dir: directionOf(language), tag: LOCALE_TAGS[language], setLanguage }),
    [language, setLanguage],
  );
}

/** Formats dates in the interface language, with Tunisian formats (LOCALE_TAGS). */
export function useDateFormat(options: Intl.DateTimeFormatOptions): (date: Date) => string {
  const { tag } = useLanguage();
  const key = JSON.stringify(options);
  // `key` stands for the options, so a new object with the same options keeps the same formatter.
  const format = useMemo(() => new Intl.DateTimeFormat(tag, options), [tag, key]);
  return useCallback((date: Date) => format.format(date), [format]);
}

/** Joins a list the way the language does, for example "A, B et C" or "A وB". */
export function useListFormat(): (items: string[]) => string {
  const { tag } = useLanguage();
  const format = useMemo(() => new Intl.ListFormat(tag, { type: 'conjunction' }), [tag]);
  return useCallback((items: string[]) => format.format(items), [format]);
}
