import { LOCALE_TAGS, type UiLocale } from '@dauphine-ey/ui';

/**
 * The interface languages are exactly the UiLocale of packages/ui: French, Arabic and English.
 * Tunisian Derja is not one of them: it is used by the chatbots only (D-32).
 */
export const LANGUAGES = Object.keys(LOCALE_TAGS) as UiLocale[];

/** The source language, and the one used when a text is missing in another. */
export const DEFAULT_LANGUAGE: UiLocale = 'fr';

/** Each language written in itself, so a person finds their own whatever the interface shows. */
export const LANGUAGE_NAMES: Record<UiLocale, string> = { fr: 'Français', ar: 'العربية', en: 'English' };

/** The choice stays in this device's localStorage only, like "Mon besoin". */
const STORAGE_KEY = 'dauphine-ey.language';

export function isUiLocale(value: unknown): value is UiLocale {
  return LANGUAGES.some((language) => language === value);
}

/** The language part of a tag such as "ar-TN" or "en-GB", if it is an interface language. */
export function toUiLocale(tag: string | undefined | null): UiLocale | null {
  const language = tag?.split('-')[0]?.toLowerCase();
  return isUiLocale(language) ? language : null;
}

export function savedLanguage(): UiLocale | null {
  try {
    return toUiLocale(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null; // Storage turned off.
  }
}

export function saveLanguage(language: UiLocale): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Private browsing or storage turned off: the choice lasts until the page is closed.
  }
}

/** The first of the browser's languages that the interface has. */
export function browserLanguage(): UiLocale | null {
  if (typeof navigator === 'undefined') return null;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const language = toUiLocale(tag);
    if (language) return language;
  }
  return null;
}

/** The saved choice, otherwise the browser's language, otherwise French. */
export function detectLanguage(): UiLocale {
  return savedLanguage() ?? browserLanguage() ?? DEFAULT_LANGUAGE;
}
