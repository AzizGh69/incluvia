import { createI18n } from '@dauphine-ey/i18n';
import { landingResources, type LandingTexts } from '@dauphine-ey/i18n/landing';

/** The saved choice, otherwise the browser's language, otherwise French. */
export const i18n = createI18n('landing', landingResources);

// Typed keys, checked against the French texts, the source language.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'landing';
    resources: { landing: LandingTexts };
  }
}
