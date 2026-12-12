// Interface languages of Dauphine-Ey: French (source), Arabic (right to left) and English.
export { createI18n, applyToDocument, type AppNamespace, type AppResources } from './createI18n';
export {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  LANGUAGE_NAMES,
  browserLanguage,
  detectLanguage,
  isUiLocale,
  saveLanguage,
  savedLanguage,
  toUiLocale,
} from './languages';
export { LanguageProvider, useDateFormat, useLanguage, useListFormat, type LanguageState } from './LanguageProvider';
export { textDirection } from './textDirection';
// The texts themselves come through react-i18next.
export { Trans, useTranslation } from 'react-i18next';
