import { useTranslation } from 'react-i18next';
import { ClipboardList, Eye, EyeOff, Inbox, MessageSquareText, Ticket } from 'lucide-react';
import { Card, ScoreSummary, StarRating, StatusLabel } from '@dauphine-ey/ui';
import { useRequests, useReviews } from '../api/queries';
import type { BusinessEstablishment } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ButtonLink } from '../components/ButtonLink';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { useFormat } from '../format';
import { newestFirst } from './RequestsPage';

/** What the business needs at a glance: where its establishment stands, its scores, its latest request and reviews. */
export function DashboardPage() {
  const { t } = useTranslation();
  const { session } = useAuth();

  return (
    <Page title={t('dashboard.title')}>
      <p className="-mt-3 text-lg text-ink">{t('dashboard.welcome', { name: session?.account.display_name })}</p>
      <RequireEstablishment>{(establishment) => <Overview establishment={establishment} />}</RequireEstablishment>
    </Page>
  );
}

function Overview({ establishment }: { establishment: BusinessEstablishment }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { scores } = establishment;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card as="section" title={establishment.name} headingLevel={2}>
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-ink">
              {t('common.establishmentLine', { category: format.category(establishment.category), city: establishment.city })}
            </p>
            <p dir="auto" className="text-ink-muted">
              {establishment.address}
            </p>
          </div>
          {/* Icon and words, not a colour alone. */}
          <p className="flex items-start gap-2 font-medium text-ink">
            {establishment.visible_on_map ? (
              <Eye aria-hidden className="mt-0.5 size-5 shrink-0 text-score-high" />
            ) : (
              <EyeOff aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
            )}
            {establishment.visible_on_map ? t('dashboard.onMap') : t('dashboard.notOnMap')}
          </p>
          <ButtonLink to="/codes-promo" variant="secondary">
            <Ticket aria-hidden />
            {t('dashboard.promoCodes')}
          </ButtonLink>
        </div>
      </Card>

      <Card as="section" title={t('dashboard.scoresTitle')} headingLevel={2}>
        {scores ? (
          <div className="flex flex-col items-start gap-4">
            <ScoreSummary
              overall={scores.overall}
              needs={{ mobility: scores.mobility, sensory: scores.sensory, vision: scores.vision, hearing: scores.hearing }}
              className="w-full"
            />
            <ButtonLink to="/rapport" variant="secondary">
              <ClipboardList aria-hidden />
              {t('dashboard.seeReport')}
            </ButtonLink>
          </div>
        ) : (
          <p className="text-ink">{t('dashboard.noScores')}</p>
        )}
      </Card>

      <LatestRequest establishmentId={establishment.id} />
      <ReviewsSummary establishmentId={establishment.id} />
    </div>
  );
}

function LatestRequest({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { data, isPending, isError } = useRequests(establishmentId);
  const latest = data ? newestFirst(data.items)[0] : undefined;

  return (
    <Card as="section" title={t('dashboard.lastRequest')} headingLevel={2}>
      {isPending ? (
        <Loading />
      ) : isError ? (
        <LoadError />
      ) : (
        <div className="flex flex-col items-start gap-4">
          {latest ? (
            <div className="flex flex-col gap-2">
              <p className="font-medium text-ink">{t(`requests.type.${latest.type}`)}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <StatusLabel status={latest.status} />
                <span className="text-sm text-ink-muted">
                  <time dateTime={latest.sent_on}>{t('requests.sentOn', { date: format.date(latest.sent_on) })}</time>
                </span>
              </div>
            </div>
          ) : (
            <p className="text-ink">{t('dashboard.noRequest')}</p>
          )}
          <ButtonLink to="/demandes" variant="secondary">
            <Inbox aria-hidden />
            {t('dashboard.allRequests')}
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}

function ReviewsSummary({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useReviews(establishmentId);

  return (
    <Card as="section" title={t('dashboard.reviewsTitle')} headingLevel={2}>
      {isPending ? (
        <Loading />
      ) : isError ? (
        <LoadError />
      ) : data.total === 0 ? (
        <p className="text-ink">{t('dashboard.noReviews')}</p>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StarRating value={average(data.items.map((review) => review.stars))} />
            <span className="text-ink-muted">{t('dashboard.reviewsCount', { count: data.total })}</span>
          </div>
          <ButtonLink to="/avis" variant="secondary">
            <MessageSquareText aria-hidden />
            {t('dashboard.seeReviews')}
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}

/** Average of the stars, to one decimal. */
function average(values: number[]) {
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}
