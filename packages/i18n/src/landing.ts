import ar from '../locales/ar/landing.json';
import en from '../locales/en/landing.json';
import fr from '../locales/fr/landing.json';
import type { AppResources } from './createI18n';

/** The landing page's texts. French is the source: see ../REVIEW.md for the state of the translations. */
export const landingResources = { fr, ar, en } satisfies AppResources;

/** The shape of the landing page's texts, for typed keys (CustomTypeOptions in the app). */
export type LandingTexts = typeof fr;
