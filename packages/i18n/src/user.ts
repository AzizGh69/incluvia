import ar from '../locales/ar/user.json';
import en from '../locales/en/user.json';
import fr from '../locales/fr/user.json';
import type { AppResources } from './createI18n';

/** The user app's texts. French is the source: see ../REVIEW.md for the state of the translations. */
export const userResources = { fr, ar, en } satisfies AppResources;

/** The shape of the user app's texts, for typed keys (CustomTypeOptions in the app). */
export type UserTexts = typeof fr;
