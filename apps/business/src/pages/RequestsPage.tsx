import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CircleCheck, ClipboardList, Plus } from 'lucide-react';
import { Card, StatusLabel } from '@dauphine-ey/ui';
import { useRequests } from '../api/queries';
import type { BusinessRequest } from '../api/types';
import { ButtonLink } from '../components/ButtonLink';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { useFormat } from '../format';

export function RequestsPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const justSent = (state as { sent?: boolean } | null)?.sent === true;

  return (
    <Page
      title={t('requests.title')}
      actions={
        <ButtonLink to="/demandes/nouvelle">
          <Plus aria-hidden />
          {t('requests.new')}
        </ButtonLink>
      }
    >
      {/* role="status": read by screen readers without interrupting them. */}
      {justSent && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border-2 border-score-high p-4 font-medium text-ink">
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-score-high" />
          {t('requests.sent')}
        </p>
      )}
      <p className="max-w-prose text-ink-muted">{t('requests.intro')}</p>
      <RequireEstablishment>{(establishment) => <RequestList establishmentId={establishment.id} />}</RequireEstablishment>
    </Page>
  );
}

function RequestList({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useRequests(establishmentId);

  if (isPending) return <Loading />;
  if (isError) return <LoadError />;
  if (data.items.length === 0) return <p className="text-ink">{t('requests.empty')}</p>;

  return (
    <ul className="flex flex-col gap-4">
      {newestFirst(data.items).map((request) => (
        <li key={request.id}>
          <RequestCard request={request} />
        </li>
      ))}
    </ul>
  );
}

export function RequestCard({ request, headingLevel = 2 }: { request: BusinessRequest; headingLevel?: 2 | 3 }) {
  const { t } = useTranslation();
  const format = useFormat();

  return (
    <Card title={t(`requests.type.${request.type}`)} headingLevel={headingLevel}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Only "pending", "published" or "rejected": a business never learns that a visit is planned (D-30). */}
          <StatusLabel status={request.status} />
          <span className="text-sm text-ink-muted">
            <time dateTime={request.sent_on}>{t('requests.sentOn', { date: format.date(request.sent_on) })}</time>
          </span>
          {request.published_on && (
            <span className="text-sm text-ink-muted">
              <time dateTime={request.published_on}>
                {t('requests.publishedOn', { date: format.date(request.published_on) })}
              </time>
            </span>
          )}
        </div>

        {request.message && (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink">{t('requests.yourMessage')}</p>
            {/* Written by the business: dir="auto" follows its own language. */}
            <p dir="auto" className="text-ink">
              {request.message}
            </p>
          </div>
        )}

        {request.status === 'rejected' && request.rejection_reason && (
          <div className="flex flex-col gap-1 rounded-xl border-2 border-danger p-3">
            <p className="text-sm font-medium text-danger">{t('requests.rejectionReason')}</p>
            <p dir="auto" className="text-ink">
              {request.rejection_reason}
            </p>
          </div>
        )}

        {request.status === 'published' && (
          <div>
            <ButtonLink to="/rapport" variant="secondary">
              <ClipboardList aria-hidden />
              {t('requests.seeReport')}
            </ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}

export function newestFirst(requests: BusinessRequest[]) {
  return [...requests].sort((a, b) => b.sent_on.localeCompare(a.sent_on));
}
