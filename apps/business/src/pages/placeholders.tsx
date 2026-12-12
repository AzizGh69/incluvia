/*
  Pages that only have their frame for now. Each one gets its real content in a later step:
  requests (step 5), opening request (step 4), report (step 5), reviews, promo codes and sign-up (step 4 and 6).
*/
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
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
      <p className="text-ink-muted">{t('common.comingSoon')}</p>
    </Page>
  );
}

export const NewOpeningRequestPage = () => <ComingSoon title="newOpening.title" needsEstablishment={false} />;
export const ReportPage = () => <ComingSoon title="report.title" />;
export const ReviewsPage = () => <ComingSoon title="reviews.title" />;
export const PromoCodesPage = () => <ComingSoon title="promoCodes.title" />;

export function SignUpPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-md">
      <Page title={t('signUp.title')}>
        <p className="text-ink-muted">{t('common.comingSoon')}</p>
        <Link to="/connexion" className="font-medium text-brand-700 underline underline-offset-4 focus-visible:focus-ring">
          {t('signUp.backToLogin')}
        </Link>
      </Page>
    </div>
  );
}
