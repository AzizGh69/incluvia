import { useTranslation } from 'react-i18next';
import { Card } from '@dauphine-ey/ui';
import { useAuth } from '../auth/AuthContext';
import { Page } from '../components/Page';
import { RequireEstablishment } from '../components/RequireEstablishment';

/** Step 3: frame only. Step 5 adds the status of the requests and the latest scores. */
export function DashboardPage() {
  const { t } = useTranslation();
  const { session } = useAuth();

  return (
    <Page title={t('dashboard.title')}>
      <p className="-mt-3 text-lg text-ink">{t('dashboard.welcome', { name: session?.account.display_name })}</p>
      <RequireEstablishment>
        {(establishment) => (
          <Card title={establishment.name} headingLevel={2}>
            <p className="text-ink-muted">{t('common.comingSoon')}</p>
          </Card>
        )}
      </RequireEstablishment>
    </Page>
  );
}
