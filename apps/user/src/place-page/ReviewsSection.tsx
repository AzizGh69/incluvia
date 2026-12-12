import { useEffect, useMemo, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, LOCALE_TAGS, StarRating, useUi } from '@dauphine-ey/ui';
import { reviewsQuery } from '../data/queries';
import { TEXTS } from '../texts';

interface Props {
  placeId: string;
  reviewCount: number;
  averageStars: number | null;
}

/**
 * Visitors' reviews: their stars are kept apart from the audit scores (CONTEXT.md 7). Loaded a page at a
 * time; "Voir plus" loads the next page and moves the focus to the first new review. The form comes next.
 */
export function ReviewsSection({ placeId, reviewCount, averageStars }: Props) {
  const { locale } = useUi();
  const query = useInfiniteQuery(reviewsQuery(placeId));
  const reviews = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const dates = useMemo(() => new Intl.DateTimeFormat(LOCALE_TAGS[locale], { dateStyle: 'long' }), [locale]);

  // After "Voir plus", put the focus on the first review that was added.
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const firstNew = useRef<number | null>(null);
  useEffect(() => {
    if (firstNew.current !== null && reviews.length > firstNew.current) {
      items.current[firstNew.current]?.focus();
      firstNew.current = null;
    }
  }, [reviews.length]);
  const loadMore = () => {
    firstNew.current = reviews.length;
    void query.fetchNextPage();
  };

  return (
    <section aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="mb-1 text-xl font-semibold">{TEXTS.reviewsSection.title}</h2>
      <p className="mb-4 text-sm text-ink-muted">{TEXTS.reviewsSection.starsNote}</p>

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line-subtle bg-surface p-4">
        {averageStars !== null && (
          <>
            <span className="sr-only">{TEXTS.reviewsSection.average}</span>
            <StarRating value={averageStars} />
          </>
        )}
        <span className={averageStars === null ? '' : 'text-ink-muted'}>{TEXTS.reviewsSection.count(reviewCount)}</span>
      </div>

      {query.isError && <p className="text-ink-muted">{TEXTS.reviewsSection.error}</p>}

      {reviews.length > 0 && (
        <ul className="grid gap-3">
          {reviews.map((review, index) => (
            <li
              key={review.id} ref={(el) => { items.current[index] = el; }} tabIndex={-1}
              className="rounded-2xl border border-line-subtle bg-surface p-4"
            >
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{review.author_name}</span>
                <StarRating value={review.stars} showValue={false} />
              </p>
              <p className="text-sm text-ink-muted">{TEXTS.reviewsSection.posted(dates.format(new Date(review.created_at)))}</p>
              {review.comment && <p className="mt-2">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      {query.hasNextPage && (
        <Button variant="secondary" className="mt-4" isPending={query.isFetchingNextPage} onPress={loadMore}>
          {query.isFetchingNextPage ? TEXTS.reviewsSection.loadingMore : TEXTS.reviewsSection.more}
        </Button>
      )}
    </section>
  );
}
