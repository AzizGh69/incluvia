import { useTranslation } from 'react-i18next';
import { ImageIcon } from 'lucide-react';
import { Card, StarRating } from '@dauphine-ey/ui';
import { useReviews } from '../api/queries';
import type { Review } from '../api/types';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { averageStars, useFormat } from '../format';

/** Reviews can only be read here: a business can neither change nor delete what customers wrote. */
export function ReviewsPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('reviews.title')}>
      <p className="-mt-3 max-w-prose text-ink-muted">{t('reviews.intro')}</p>
      <RequireEstablishment>{(establishment) => <ReviewList establishmentId={establishment.id} />}</RequireEstablishment>
    </Page>
  );
}

function ReviewList({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useReviews(establishmentId);

  if (isPending) return <Loading />;
  if (isError) return <LoadError />;
  if (data.total === 0) return <p className="text-ink">{t('reviews.empty')}</p>;

  const reviews = [...data.items].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <Card as="section" title={t('reviews.average')} headingLevel={2}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StarRating value={averageStars(reviews.map((review) => review.stars))} />
          <span className="text-ink-muted">{t('dashboard.reviewsCount', { count: data.total })}</span>
        </div>
      </Card>
      <section aria-labelledby="all-reviews" className="flex flex-col gap-4">
        <h2 id="all-reviews" className="text-xl font-semibold text-ink">
          {t('reviews.listTitle')}
        </h2>
        <ul className="flex flex-col gap-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <ReviewCard review={review} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const { t } = useTranslation();
  const format = useFormat();
  const day = review.created_at.slice(0, 10);

  return (
    <Card title={review.author_name}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <StarRating value={review.stars} />
          <span className="text-sm text-ink-muted">
            <time dateTime={review.created_at}>{t('reviews.writtenOn', { date: format.date(day) })}</time>
          </span>
        </div>
        {review.comment && (
          // Written by the customer: dir="auto" follows the language of the comment.
          <p dir="auto" className="text-ink">
            {review.comment}
          </p>
        )}
        {review.image_url && (
          // A link with words rather than an image without a description: customers do not describe their photos.
          <a
            href={review.image_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 self-start font-medium text-brand-700 underline underline-offset-4 focus-visible:focus-ring"
          >
            <ImageIcon aria-hidden className="size-5" />
            {t('reviews.photo', { name: review.author_name })}
          </a>
        )}
      </div>
    </Card>
  );
}
