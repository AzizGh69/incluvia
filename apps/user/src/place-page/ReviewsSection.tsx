import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router';
import { CircleCheck, PenLine } from 'lucide-react';
import { useDateFormat, useTranslation } from '@dauphine-ey/i18n';
import { Button, StarRating, cx, useUi } from '@dauphine-ey/ui';
import { useAuth } from '../auth/AuthContext';
import { authPath, WRITE_REVIEW_HASH } from '../auth/redirect';
import { reviewsQuery } from '../data/queries';
import { ReportReview } from './ReportReview';
import { ReviewForm } from './ReviewForm';

interface Props {
  placeId: string;
  reviewCount: number;
  averageStars: number | null;
  /** In the summary: two reviews, and the others on request. */
  short?: boolean;
}

/**
 * Visitors' reviews: their stars are kept apart from the audit scores (CONTEXT.md 7). Loaded a page at a
 * time; "see more" loads the next page and moves the focus to the first new review.
 * Everything is readable without an account; writing a review needs one (D-11).
 */
export function ReviewsSection({ placeId, reviewCount, averageStars, short = false }: Props) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const query = useInfiniteQuery(reviewsQuery(placeId));
  const reviews = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const formatDate = useDateFormat({ dateStyle: 'long' });
  const [all, setAll] = useState(!short);
  const shown = all ? reviews : reviews.slice(0, 2);

  // After "see more", put the focus on the first review that was added.
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const firstNew = useRef<number | null>(null);
  useEffect(() => {
    if (firstNew.current !== null && reviews.length > firstNew.current) {
      items.current[firstNew.current]?.focus();
      firstNew.current = null;
    }
  }, [reviews.length]);
  const loadMore = () => {
    if (!all) {
      setAll(true);
      requestAnimationFrame(() => items.current[2]?.focus());
      return;
    }
    firstNew.current = reviews.length;
    void query.fetchNextPage();
  };

  return (
    <div>
      {!short && <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line-subtle bg-surface p-4">
        {averageStars !== null && (
          <>
            <span className="sr-only">{t('reviewsSection.average')}</span>
            <StarRating value={averageStars} />
          </>
        )}
        <span className={averageStars === null ? '' : 'text-ink-muted'}>{t('reviewsSection.count', { count: reviewCount, n: formatNumber(reviewCount) })}</span>
      </div>}

      {!short && <WriteReview placeId={placeId} />}

      {query.isError && <p className="text-ink-muted">{t('reviewsSection.error')}</p>}

      {shown.length > 0 && (
        <ul className="grid gap-3">
          {shown.map((review, index) => (
            <li
              key={review.id} ref={(el) => { items.current[index] = el; }} tabIndex={-1}
              className={cx('rounded-2xl border border-line-subtle bg-surface', short ? 'p-3 text-sm' : 'p-4', short && index > 1 && 'reveal')}
            >
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <bdi className="font-semibold">{review.author_name}</bdi>
                <StarRating value={review.stars} showValue={false} />
              </p>
              <p className="text-sm text-ink-muted">{t('reviewsSection.posted', { date: formatDate(new Date(review.created_at)) })}</p>
              {/* Reviews can be in any language: each keeps its own direction. */}
              {review.comment && <p dir="auto" className="mt-2 break-words whitespace-pre-line">{review.comment}</p>}
              {review.image_url && (
                <img
                  src={review.image_url} alt={t('reviewsSection.imageAlt', { name: review.author_name })} loading="lazy"
                  className="mt-3 max-h-60 max-w-full rounded-xl border border-line-subtle object-contain"
                />
              )}
              <ReportReview placeId={placeId} review={review} />
            </li>
          ))}
        </ul>
      )}

      {(query.hasNextPage || shown.length < reviews.length) && (
        <Button variant="secondary" className="mt-4" isPending={query.isFetchingNextPage} onPress={loadMore}>
          {query.isFetchingNextPage ? t('reviewsSection.loadingMore') : t('reviewsSection.more')}
        </Button>
      )}
      {short && <div className="mt-4 *:mb-0"><WriteReview placeId={placeId} /></div>}
    </div>
  );
}

/**
 * "Write a review". Without an account it leads to the login page, which comes back here with the form open
 * (WRITE_REVIEW_HASH). With one, it opens the form in place.
 */
function WriteReview({ placeId }: { placeId: string }) {
  const { t } = useTranslation();
  const { account } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [posted, setPosted] = useState(false);
  const thanks = useRef<HTMLParagraphElement>(null);

  // Back from the login page: open the form, then take the anchor out of the address.
  const asked = location.hash === WRITE_REVIEW_HASH;
  useEffect(() => {
    if (!asked || !account) return;
    setOpen(true);
    setPosted(false);
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: location.state });
  }, [asked, account, navigate, location.pathname, location.search, location.state]);

  useEffect(() => { if (posted) thanks.current?.focus(); }, [posted]);

  if (!account) {
    return (
      <div className="mb-4 grid justify-items-start gap-2">
        <Link
          to={authPath('login', `/place/${placeId}${WRITE_REVIEW_HASH}`)} aria-describedby="review-account-note"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-fill px-4 font-medium text-on-fill hover:bg-fill-strong focus-visible:focus-ring"
        >
          <PenLine aria-hidden className="size-5 shrink-0" />
          {t('reviewForm.write')}
        </Link>
        <p id="review-account-note" className="text-sm text-ink-muted">{t('reviewForm.accountNeeded')}</p>
      </div>
    );
  }

  if (open) {
    return (
      <div className="mb-4">
        <ReviewForm
          placeId={placeId}
          onPosted={() => { setOpen(false); setPosted(true); }}
          onCancel={() => { setOpen(false); requestAnimationFrame(() => document.getElementById('write-review-button')?.focus()); }}
        />
      </div>
    );
  }

  return (
    <div className="mb-4 grid justify-items-start gap-3">
      {posted && (
        <p ref={thanks} tabIndex={-1} role="status" className="flex items-center gap-2 rounded-xl border-2 border-brand-700 bg-surface p-3 font-medium">
          <CircleCheck aria-hidden className="size-5 shrink-0 text-brand-700" />
          {t('reviewForm.posted')}
        </p>
      )}
      <Button id="write-review-button" onPress={() => { setOpen(true); setPosted(false); }}>
        <PenLine aria-hidden />
        {t('reviewForm.write')}
      </Button>
    </div>
  );
}
