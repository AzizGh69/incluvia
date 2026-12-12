import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Card, ScoreSummary } from '@dauphine-ey/ui';
import { queries, type Place } from '../api/api';
import { ErrorNotice, Loading, textLink } from '../app/feedback';
import { Page } from '../app/Page';
import { texts } from '../texts';

const t = texts.places;

/** Category and city. Another category than the known ones is shown as it was typed. */
export function PlaceLine({ place }: { place: Place }) {
  const category = Object.hasOwn(t.categories, place.category) ? t.categories[place.category] : place.category;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
      {category}, {place.city}
      {place.is_sample && <span className="rounded-full border border-line px-3 py-0.5 text-sm text-ink">{t.sample}</span>}
    </p>
  );
}

export function PlaceScores({ scores: { overall, ...needs } }: { scores: Place['scores'] }) {
  return <ScoreSummary overall={overall} needs={needs} />;
}

/** A simple way to a place, also for people who cannot use the map. Filters and markers come with issue #19. */
export function PlacesPage() {
  const places = useQuery(queries.places());
  return (
    <Page title={t.title}>
      <div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="mt-1 text-ink-muted">{t.intro}</p>
      </div>
      <ErrorNotice error={places.error} onRetry={() => void places.refetch()} />
      {places.isPending && <Loading />}
      {places.data?.length === 0 && <p>{t.empty}</p>}
      <ul className="flex flex-col gap-4">
        {places.data?.map((place) => (
          <li key={place.id}>
            <Card headingLevel={2} title={<Link to={`/place/${place.id}`} className={textLink}>{place.name}</Link>}>
              <div className="flex flex-col gap-3">
                <PlaceLine place={place} />
                <PlaceScores scores={place.scores} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </Page>
  );
}
