import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { Card } from '@dauphine-ey/ui';
import type { BusinessEstablishment } from '../api/types';
import { useEstablishment } from '../establishment/EstablishmentContext';
import { ButtonLink } from './ButtonLink';

/** Shows the page only once the selected establishment is known, with clear messages otherwise. */
export function RequireEstablishment({ children }: { children: (establishment: BusinessEstablishment) => ReactNode }) {
  const { t } = useTranslation();
  const { selected, isPending, isError } = useEstablishment();

  if (isPending) return <p role="status" className="text-ink-muted">{t('common.loading')}</p>;
  if (isError) return <p role="alert" className="text-danger">{t('common.loadError')}</p>;
  if (!selected) return <NoEstablishment />;
  return children(selected);
}

export function NoEstablishment() {
  const { t } = useTranslation();
  return (
    <Card title={t('noEstablishment.title')} headingLevel={2}>
      <div className="flex flex-col items-start gap-4">
        <p className="text-ink">{t('noEstablishment.text')}</p>
        <ButtonLink to="/demandes/nouvelle">
          <Plus aria-hidden />
          {t('noEstablishment.action')}
        </ButtonLink>
      </div>
    </Card>
  );
}
