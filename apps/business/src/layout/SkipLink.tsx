import { useTranslation } from 'react-i18next';

/**
 * First thing reached with the Tab key: lets keyboard and screen reader users skip the header and menu.
 * Hidden until it receives focus.
 */
export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#contenu"
      className="sr-only rounded-xl bg-surface px-4 py-2 font-medium text-brand-800 shadow-lg focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:focus-ring"
    >
      {t('layout.skipToContent')}
    </a>
  );
}
