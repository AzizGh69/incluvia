// Lets TypeScript check translation keys: t('nav.dashbord') is underlined because the key does not exist.
import 'i18next';
import type fr from './locales/fr.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof fr };
  }
}
