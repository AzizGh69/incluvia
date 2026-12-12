import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Flag, PenLine } from 'lucide-react';
import { Button, Card, LOCALE_TAGS, StarRating } from '@dauphine-ey/ui';
import { queries, type Review } from '../api/api';
import { imageAddress } from '../api/client';
import { buttonLink, ErrorNotice, Loading, SuccessNotice } from '../app/feedback';
import { texts } from '../texts';
import { ReportForm } from './ReportForm';

const t = texts.reviews;
const dates = new Intl.DateTimeFormat(LOCALE_TAGS.fr, { dateStyle: 'long' });

export function Reviews({ placeId, count, average }: { placeId: string; count: number; average: number | null }) {
  const reviews = useInfiniteQuery(queries.reviews(placeId));
  // A review posted meanwhile moves the others: the same one can be in two pages.
  const items = [...new Map(reviews.data?.pages.flatMap((page) => page.items).map((item) => [item.id, item])).values()];
  const published = (useLocation().state as { published?: boolean } | null)?.published === true;
  const message = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const firstNew = useRef<number | null>(null);

  useEffect(() => {
    if (published) message.current?.focus();
  }, [published]);
  // The button moves or disappears: the keyboard continues from the first new review.
  useEffect(() => {
    if (firstNew.current === null || items.length <= firstNew.current) return;
    (list.current?.children[firstNew.current] as HTMLElement | undefined)?.focus();
    firstNew.current = null;
  }, [items.length]);

  return (
    <section aria-labelledby="reviews" className="flex flex-col gap-4">
      <h2 id="reviews" className="text-xl font-semibold">{t.title}</h2>
      {published && <SuccessNotice ref={message}>{t.published}</SuccessNotice>}
      {average !== null && <p className="flex flex-wrap items-center gap-x-3"><StarRating value={average} /> {t.count(count)}</p>}
      <p className="text-ink-muted">{t.note}</p>
      <Link to={`/place/${placeId}/review`} className={buttonLink}><PenLine aria-hidden className="size-5" /> {t.write}</Link>
      {reviews.isPending && <Loading />}
      {reviews.data && items.length === 0 && <p>{t.empty}</p>}
      <ul ref={list} className="flex flex-col gap-4">
        {items.map((review) => <li key={review.id} tabIndex={-1}><ReviewCard placeId={placeId} review={review} /></li>)}
      </ul>
      <ErrorNotice error={reviews.error} onRetry={() => void (reviews.data ? reviews.fetchNextPage() : reviews.refetch())} />
      {reviews.hasNextPage && !reviews.error && (
        <Button
          variant="secondary" className="self-start" isPending={reviews.isFetchingNextPage}
          onPress={() => {
            firstNew.current = items.length;
            void reviews.fetchNextPage();
          }}
        >
          {t.more}
        </Button>
      )}
    </section>
  );
}

function ReviewCard({ placeId, review }: { placeId: string; review: Review }) {
  const { author_name: author } = review;
  const [missing, setMissing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const button = useRef<HTMLDivElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reported) thanks.current?.focus();
  }, [reported]);

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <h3 className="font-medium break-words">{t.by(author, dates.format(new Date(review.created_at)))}</h3>
        <StarRating value={review.stars} />
        {review.comment
          // Reviews come in several languages: the direction follows the text.
          ? <p dir="auto" className="break-words whitespace-pre-line">{review.comment}</p>
          : <p className="text-ink-muted">{t.noComment}</p>}
        {review.image_url && (missing
          ? <p className="text-ink-muted">{t.imageMissing}</p>
          : (
            <img
              src={imageAddress(review.image_url)} alt={t.imageAlt(author)} loading="lazy" onError={() => setMissing(true)}
              className="max-h-96 max-w-full self-start rounded-xl"
            />
          ))}
        {reported ? <SuccessNotice ref={thanks}>{texts.report.done}</SuccessNotice> : (
          <div ref={button}>
            <Button
              variant="ghost" aria-expanded={reporting} aria-label={texts.report.openLabel(author)} onPress={() => setReporting(!reporting)}
            >
              <Flag aria-hidden /> {texts.report.open}
            </Button>
          </div>
        )}
        {reporting && !reported && (
          <ReportForm
            placeId={placeId} reviewId={review.id} onDone={() => setReported(true)}
            onCancel={() => {
              setReporting(false);
              button.current?.querySelector('button')?.focus();
            }}
          />
        )}
      </div>
    </Card>
  );
}
