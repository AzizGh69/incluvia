/*
  Pages that only have their frame for now. Each one gets its real content in a later step:
  reviews and promo codes (step 6).
*/
import { useTranslation } from 'react-i18next';
import type { ParseKeys } from 'i18next';
import { Page } from '../components/Page';
import { RequireEstablishment } from '../components/RequireEstablishment';

function ComingSoon({ title, needsEstablishment = true }: { title: ParseKeys; needsEstablishment?: boolean }) {
  const { t } = useTranslation();
  const text = <p className="text-ink-muted">{t('common.comingSoon')}</p>;
  return (
    <Page title={t(title)}>{needsEstablishment ? <RequireEstablishment>{() => text}</RequireEstablishment> : text}</Page>
  );
}

export const ReviewsPage = () => <ComingSoon title="reviews.title" />;
export const PromoCodesPage = () => <ComingSoon title="promoCodes.title" />;
