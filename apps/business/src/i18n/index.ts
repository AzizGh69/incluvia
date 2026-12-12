/*
  Languages of the business space: French, Arabic (right to left) and English.
  Derja waits for Q-07. The texts live in locales/*.json, one file per language.
  The chosen language is remembered on the device and sets <html lang> and <html dir>.
*/
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { LOCALE_TAGS, directionOf, type UiLocale } from '@dauphine-ey/ui';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

/** Each language name is written in its own language, so everyone can find theirs. */
export const LANGUAGES: Array<{ code: UiLocale; name: string }> = [
  { code: 'fr', name: 'Français' },
  { code: 'ar', name: 'العربية' },
  { code: 'en', name: 'English' },
];

const STORAGE_KEY = 'dauphine-ey:language';

export function isLanguage(value: unknown): value is UiLocale {
  return value === 'fr' || value === 'ar' || value === 'en';
}

function storedLanguage(): UiLocale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLanguage(value) ? value : 'fr';
  } catch {
    return 'fr';
  }
}

function applyToDocument(language: UiLocale) {
  document.documentElement.lang = LOCALE_TAGS[language];
  document.documentElement.dir = directionOf(language);
}

i18n.on('languageChanged', (language) => {
  if (!isLanguage(language)) return;
  applyToDocument(language);
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage can be refused (private browsing): the language still applies until the page closes.
  }
});

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: ar }, en: { translation: en } },
  lng: storedLanguage(),
  fallbackLng: 'fr',
  supportedLngs: ['fr', 'ar', 'en'],
  // React already escapes the text it displays.
  interpolation: { escapeValue: false },
  // The texts are bundled with the app, so they are ready at once.
  initAsync: false,
});

export default i18n;
