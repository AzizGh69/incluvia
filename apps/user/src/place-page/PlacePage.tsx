import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FlaskConical, MapPin, Phone } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { categoryLabel } from '../data/category';
import { useAuth } from '../auth/AuthContext';
import { opensForm } from '../auth/redirect';
import { AccountButton } from '../components/AccountButton';
import { useSlow } from '../components/useSlow';
import { Button } from '@dauphine-ey/ui';
import { isNotFound, type EstablishmentDetails } from '../api/types';
import { establishmentQuery } from '../data/queries';
import { useMap } from '../map/MapContext';
import { usePlaces } from '../places/PlacesContext';
import { CriteriaSection } from './CriteriaSection';
import { PromoSection } from './PromoSection';
import { ReviewsSection } from './ReviewsSection';
import { ScoresSection } from './ScoresSection';

/**
 * The establishment page, at /place/:id, over the map (which stays mounted underneath).
 * It shows only what the API's EstablishmentDetails holds: nothing about the auditor or the visit date (D-06).
 */
export function PlacePage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const query = useQuery(establishmentQuery(id));
  useKeepMapOnPlace(id, query.data !== undefined);
  const slow = useSlow(query.isPending);

  let content: ReactNode;
  if (query.data) content = <PlaceContent place={query.data} />;
  else if (query.isPending) content = <p role="status" className="py-8 text-ink-muted">{slow ? t('list.waiting') : t('page.loading')}</p>;
  else if (isNotFound(query.error)) content = <Message title={t('page.notFound.title')} text={t('page.notFound.text')} />;
  else {
    content = (
      <Message title={t('page.error.title')} text={t('page.error.text')}>
        <Button variant="secondary" onPress={() => void query.refetch()}>{t('page.error.retry')}</Button>
      </Message>
    );
  }

  return (
    // `key` starts each place at the top of the page, with the focus on its title.
    <div key={id} className="pointer-events-auto absolute inset-0 z-3 scroll-pb-chat-bubble overflow-y-auto bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-4 pt-3 pb-chat-bubble">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackToMap />
          <AccountButton />
        </div>
        {content}
      </div>
    </div>
  );
}

/**
 * Keeps the map ready for the way back: the place stays selected, so its card shows again. When the page
 * was opened directly from a link, the map also moves to the place, since there is no earlier view to keep.
 */
function useKeepMapOnPlace(id: string, exists: boolean) {
  const { map } = useMap();
  const { places, selectPlace, focusPlace } = usePlaces();
  const location = useLocation();
  const openedDirectly = location.key === 'default';
  // From the list, the place is not selected: switching to the map later must not open its card.
  const fromList = (location.state as { fromList?: boolean } | null)?.fromList === true;
  const moved = useRef(false);
  const known = exists && places.some((p) => p.id === id);

  useEffect(() => {
    if (!known || fromList) return;
    if (openedDirectly && map && !moved.current) {
      moved.current = true;
      focusPlace(id);
    } else {
      selectPlace(id);
    }
  }, [known, fromList, openedDirectly, map, id, focusPlace, selectPlace]);
}

/** A real link to the map. After a move inside the app it goes back in the history instead, like the phone's back button, so the map is not stacked twice. */
function BackToMap() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  // After logging in, the login page was replaced in the history: going back would land on this page again.
  const afterAuth = (location.state as { afterAuth?: boolean } | null)?.afterAuth === true;
  const inAppHistory = location.key !== 'default' && !afterAuth;
  const back = (event: MouseEvent<HTMLAnchorElement>) => {
    const plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (inAppHistory && plainClick) {
      event.preventDefault();
      void navigate(-1);
    }
  };
  return (
    <Link
      to="/" onClick={back}
      className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-xl pe-3 font-semibold text-brand-700 underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />
      {t('page.back')}
    </Link>
  );
}

/** Puts the focus on the page's title when it appears, so screen readers start there, and names the browser tab after it. */
function useFocusOnMount<T extends HTMLElement>(title: string, focus = true) {
  const { t } = useTranslation();
  const ref = useRef<T>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [title]); // Only when the page appears: `focus` is read then, not followed.
  useEffect(() => {
    document.title = t('page.documentTitle', { name: title });
    return () => { document.title = t('app.title'); };
  }, [t, title]);
  return ref;
}

function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const heading = useFocusOnMount<HTMLHeadingElement>(title);
  return (
    <div className="py-6">
      <h1 ref={heading} tabIndex={-1} className="mb-2 text-2xl font-bold">{title}</h1>
      <p className="mb-4 text-ink-muted">{text}</p>
      {children}
    </div>
  );
}

function PlaceContent({ place }: { place: EstablishmentDetails }) {
  const { t } = useTranslation();
  // Back from the login page to write or report a review, the focus goes to that form instead.
  const { hash } = useLocation();
  const { account } = useAuth();
  const writing = opensForm(hash) && account !== null;
  const heading = useFocusOnMount<HTMLHeadingElement>(place.name, !writing);
  return (
    <article aria-labelledby="place-title" className="grid gap-8">
      <header>
        <h1 id="place-title" ref={heading} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">{place.name}</h1>
        <p className="mt-1 text-ink-muted">{categoryLabel(t, place.category)} · {place.city}</p>
        {place.is_sample && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-ink-muted px-3 py-1 text-sm font-semibold">
              <FlaskConical aria-hidden className="size-4 shrink-0" />
              {t('page.sampleBadge')}
            </span>
            <span className="text-sm text-ink-muted">{t('page.sampleNote')}</span>
          </p>
        )}
        {/* Texts from the API keep their own direction (dir="auto"), whatever the interface language. */}
        {place.description && <p dir="auto" className="mt-3">{place.description}</p>}
      </header>

      <ScoresSection scores={place.scores} />
      <CriteriaSection scores={place.scores} findings={place.criteria} />

      <section aria-labelledby="info-title">
        <h2 id="info-title" className="mb-3 text-xl font-semibold">{t('infoSection.title')}</h2>
        <dl className="grid gap-3">
          <div className="relative ps-8">
            <dt className="text-sm text-ink-muted">
              <MapPin aria-hidden className="absolute start-0 top-0.5 size-5 text-brand-700" />
              {t('infoSection.address')}
            </dt>
            <dd dir="auto">{place.address}</dd>
          </div>
          <div className="relative ps-8">
            <dt className="text-sm text-ink-muted">
              <Phone aria-hidden className="absolute start-0 top-0.5 size-5 text-brand-700" />
              {t('infoSection.phone')}
            </dt>
            <dd>
              {place.phone ? (
                <a
                  href={`tel:${place.phone.replace(/\s/g, '')}`} dir="ltr"
                  className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4"
                >
                  {place.phone}
                </a>
              ) : (
                t('infoSection.noPhone')
              )}
            </dd>
          </div>
        </dl>
      </section>

      <ReviewsSection placeId={place.id} reviewCount={place.review_count} averageStars={place.average_stars} />
      <PromoSection codes={place.promo_codes} />
    </article>
  );
}
