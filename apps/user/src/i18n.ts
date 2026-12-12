import { createI18n } from '@dauphine-ey/i18n';
import { userResources, type UserTexts } from '@dauphine-ey/i18n/user';

/** The user app's languages: the saved choice, otherwise the browser's language, otherwise French. */
export const i18n = createI18n('user', userResources);

// Typed keys: t('page.back') is checked against the French texts, the source language.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'user';
    resources: { user: UserTexts };
  }
}
