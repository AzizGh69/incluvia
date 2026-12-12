import { useTranslation } from 'react-i18next';

/** While data loads. role="status": screen readers say it without interrupting. */
export function Loading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="text-ink-muted">
      {t('common.loading')}
    </p>
  );
}

/** When data could not be loaded. role="alert": screen readers say it straight away. */
export function LoadError() {
  const { t } = useTranslation();
  return (
    <p role="alert" className="font-medium text-danger">
      {t('common.loadError')}
    </p>
  );
}
