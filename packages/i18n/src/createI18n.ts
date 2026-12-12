import i18next, { type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { directionOf, type UiLocale } from '@dauphine-ey/ui';
import { DEFAULT_LANGUAGE, LANGUAGES, detectLanguage, toUiLocale } from './languages';

/** One namespace per app, each with its own file: locales/<language>/<app>.json. */
export type AppNamespace = 'user' | 'admin' | 'business' | 'landing';

/** The texts of one app in each language. French is complete; a text missing in another language falls back to it. */
export type AppResources = { fr: object } & Partial<Record<Exclude<UiLocale, 'fr'>, object>>;

/** Sets lang and dir on <html>, which the layout's logical classes (start, end, ms, pe...) follow. */
export function applyToDocument(language: string): void {
  if (typeof document === 'undefined') return;
  const locale = toUiLocale(language) ?? DEFAULT_LANGUAGE;
  document.documentElement.lang = locale;
  document.documentElement.dir = directionOf(locale);
}

/**
 * Creates the i18next instance of one app, in the detected language, and keeps <html> in step with it.
 * Call it once, before the first render, and pass the result to <LanguageProvider>.
 */
export function createI18n(namespace: AppNamespace, resources: AppResources): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    resources: Object.fromEntries(
      LANGUAGES.flatMap((language) => (resources[language] ? [[language, { [namespace]: resources[language] }]] : [])),
    ),
    lng: detectLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: LANGUAGES,
    ns: [namespace],
    defaultNS: namespace,
    // React already escapes what it renders.
    interpolation: { escapeValue: false },
    // The texts are bundled, so the instance is ready before the first render.
    initAsync: false,
    returnEmptyString: false,
  });
  applyToDocument(instance.language);
  instance.on('languageChanged', applyToDocument);
  return instance;
}
