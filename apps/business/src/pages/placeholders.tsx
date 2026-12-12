/*
  Pages that only have their frame for now. Each one gets its real content in a later step:
  requests and report (step 5), reviews and promo codes (step 6).
*/
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Plus } from 'lucide-react';
import type { ParseKeys } from 'i18next';
import { ButtonLink } from '../components/ButtonLink';
import { Page } from '../components/Page';
import { RequireEstablishment } from '../components/RequireEstablishment';

function ComingSoon({ title, needsEstablishment = true }: { title: ParseKeys; needsEstablishment?: boolean }) {
  const { t } = useTranslation();
  const text = <p className="text-ink-muted">{t('common.comingSoon')}</p>;
  return (
    <Page title={t(title)}>{needsEstablishment ? <RequireEstablishment>{() => text}</RequireEstablishment> : text}</Page>
  );
}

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
      <p className="text-ink-muted">{t('common.comingSoon')}</p>
    </Page>
  );
}

export const ReportPage = () => <ComingSoon title="report.title" />;
export const ReviewsPage = () => <ComingSoon title="reviews.title" />;
export const PromoCodesPage = () => <ComingSoon title="promoCodes.title" />;
