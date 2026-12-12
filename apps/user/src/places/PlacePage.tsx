import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { queries } from '../api/api';
import { ErrorNotice, Loading, textLink } from '../app/feedback';
import { Page } from '../app/Page';
import { Reviews } from '../reviews/Reviews';
import { texts } from '../texts';
import { PlaceLine, PlaceScores } from './PlacesPage';

const t = texts.places;

/** A place with its scores and reviews. The ten criteria and the promo codes come with issue #19. */
export function PlacePage() {
  const { id = '' } = useParams();
  const { data: place, error, isPending, refetch } = useQuery(queries.place(id));
  return (
    <Page title={place?.name ?? t.title}>
      <Link to="/places" className={`${textLink} inline-flex min-h-11 items-center self-start`}>{t.back}</Link>
      {!place && <h1 className="sr-only">{t.title}</h1>}
      <ErrorNotice error={error} onRetry={() => void refetch()} />
      {isPending && <Loading />}
      {place && (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold break-words">{place.name}</h1>
            <PlaceLine place={place} />
            {place.description && <p dir="auto">{place.description}</p>}
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-ink-muted">{t.address}</dt>
              <dd dir="auto">{place.address}</dd>
              {place.phone && (
                <>
                  <dt className="text-ink-muted">{t.phone}</dt>
                  <dd><bdi dir="ltr">{place.phone}</bdi></dd>
                </>
              )}
            </dl>
          </div>
          <section aria-labelledby="scores">
            <h2 id="scores" className="mb-3 text-xl font-semibold">{t.scores}</h2>
            <PlaceScores scores={place.scores} />
          </section>
          <Reviews placeId={place.id} count={place.review_count} average={place.average_stars} />
        </>
      )}
    </Page>
  );
}
