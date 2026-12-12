import { useTranslation } from 'react-i18next';
import { ButtonLink } from '../components/ButtonLink';
import { Page } from '../components/Page';

/** Shown for any address that matches no page. */
export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('notFound.title')}>
      <p className="text-ink-muted">{t('notFound.text')}</p>
      <div>
        <ButtonLink to="/">{t('notFound.back')}</ButtonLink>
      </div>
    </Page>
  );
}
