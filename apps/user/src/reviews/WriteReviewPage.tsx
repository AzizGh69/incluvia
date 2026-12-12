import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queries, type NewReview } from '../api/api';
import { ErrorNotice, Loading, textLink } from '../app/feedback';
import { Page } from '../app/Page';
import { AccountGate } from '../session/AccountGate';
import { texts } from '../texts';
import { ReviewForm } from './ReviewForm';

const t = texts.write;

export function WriteReviewPage() {
  const { id = '' } = useParams();
  const place = useQuery(queries.place(id));
  const client = useQueryClient();
  const navigate = useNavigate();
  // Here, above the login, so that an expired session does not lose it.
  const [draft, setDraft] = useState<NewReview>({ stars: 0, comment: '', image: null });

  return (
    <Page title={t.title}>
      <div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        {place.data && <p className="mt-1 text-ink-muted">{t.about(place.data.name)}</p>}
      </div>
      <ErrorNotice error={place.error} onRetry={() => void place.refetch()} />
      {place.isPending && <Loading />}
      {place.data && (
        <AccountGate reason={t.needsAccount} expiredReason={t.kept} headingLevel={2}>
          <ReviewForm
            placeId={id} draft={draft} onChange={setDraft}
            onPosted={() => {
              // The list starts again from its first page, where the new review is.
              client.removeQueries({ queryKey: ['place', id, 'reviews'] });
              void client.invalidateQueries({ queryKey: ['place', id] });
              void navigate(`/place/${id}`, { replace: true, state: { published: true } });
            }}
          />
        </AccountGate>
      )}
      <Link to={place.error ? '/places' : `/place/${id}`} className={`${textLink} inline-flex min-h-11 items-center self-start`}>
        {t.cancel}
      </Link>
    </Page>
  );
}
