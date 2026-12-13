import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useParams } from 'react-router';
import { BadgeCheck, ChevronDown, ChevronUp, FlaskConical, MapPin, Maximize2, MessageCircleQuestion, Minimize2, Phone, Store, X } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, cx } from '@dauphine-ey/ui';
import { isNotFound } from '../api/types';
import { useDocked } from '../assistant/assistantLayout';
import { setAssistantOpen } from '../assistant/assistantOpen';
import { useAuth } from '../auth/AuthContext';
import { opensForm } from '../auth/redirect';
import { MoreButton } from '../components/MoreButton';
import { PHONE, WIDE, useMedia } from '../components/useMedia';
import { categoryLabel } from '../data/category';
import { isSampleListing } from '../data/establishments';
import type { Place, PlaceDetails } from '../data/places';
import { establishmentQuery } from '../data/queries';
import { useMap } from '../map/MapContext';
import { isInView, visibleOffset } from '../map/visibleArea';
import { hasPreferences } from '../places/matching';
import { MatchReasons } from '../places/MatchReasons';
import { PlaceCover, illustrationPhoto, usePlacePhotos } from '../places/PlaceCover';
import { usePlaces } from '../places/PlacesContext';
import { usePreferences } from '../places/preferences';
import { Rating } from '../places/Rating';
import { usePanelInset } from '../places/usePanelInset';
import { usePlaceNavigation } from '../places/usePlaceNavigation';
import { AccessSection } from './AccessSection';
import { PromoSection } from './PromoSection';
import { VisitorFeedback } from './VisitorFeedback';
import { ReviewsSection } from './ReviewsSection';
import { SourceTag } from './SourceTag';

/**
 * A place, at /place/:id, in a panel over the map, which stays visible and usable (it is not a dialog).
 * First a summary, to decide quickly; then "see everything" makes the panel larger and shows the full profile.
 * Beside the map on a large screen, a sheet at the bottom on a phone.
 * It shows only what the API's EstablishmentDetails holds. Who checked the place is a kind of auditor, never a name, and
 * there is no visit date (D-06).
 */
export function PlacePanel() {
  const { id = '' } = useParams();
  // `key`: each place starts with its own summary, at the top, with the focus on its name.
  return <Panel key={id} id={id} />;
}

function Panel({ id }: { id: string }) {
  const { t } = useTranslation();
  const query = useQuery(establishmentQuery(id));
  // The map already knows its name and scores: they show at once, while the rest loads.
  const known = usePlaces().places.find((p) => p.id === id);
  const { closePlace } = usePlaceNavigation();
  const { hash } = useLocation();
  const { account } = useAuth();
  // Back from the login page to write or report a review, the form is in the full profile and takes the focus.
  const writing = opensForm(hash);
  const [full, setFull] = useState(writing);
  const panel = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const phone = useMedia(PHONE);
  const wide = useMedia(WIDE);
  const docked = useDocked();
  usePanelInset(panel, true);
  useShowOnMap(id);

  const resize = (next: boolean) => {
    setFull(next);
    // The top of the profile, not the middle of a text that was not there before.
    for (const box of [scroller.current, panel.current]) if (box) box.scrollTop = 0;
  };
  const close = () => closePlace(id);
  const drag = useSheetDrag(panel, { up: () => resize(true), down: () => (full ? resize(false) : close()) });

  let content: ReactNode;
  if (query.data ?? (query.isPending && known)) content = <Profile place={(query.data ?? known)!} details={query.data} full={full} titleId={titleId} takeFocus={!(writing && account !== null)} />;
  else if (query.isPending) content = <p role="status" className="p-5 text-ink-muted">{t('page.loading')}</p>;
  else if (isNotFound(query.error)) content = <Message titleId={titleId} title={t('page.notFound.title')} text={t('page.notFound.text')} />;
  else {
    content = (
      <Message titleId={titleId} title={t('page.error.title')} text={t('page.error.text')}>
        <Button variant="secondary" onPress={() => void query.refetch()}>{t('page.error.retry')}</Button>
      </Message>
    );
  }

  return (
    <section
      ref={panel} aria-labelledby={titleId} data-sheet data-full={full || undefined}
      onKeyDown={(event) => {
        // Not while writing: Escape must not throw a review away.
        if (event.key === 'Escape' && !(event.target as HTMLElement).closest('input, textarea, select, form')) close();
      }}
      className="side-panel side-place @container pointer-events-auto flex flex-col overflow-clip rounded-3xl bg-surface text-ink shadow-float"
    >
      {phone && (
        <div {...drag} className="absolute inset-x-0 top-0 z-2 grid h-11 cursor-grab touch-none place-items-center short:hidden">
          <button
            type="button" aria-expanded={full} aria-label={t(full ? 'panel.less' : 'panel.more')} onClick={() => resize(!full)}
            className="grid h-11 w-20 cursor-pointer place-items-start justify-center pt-2"
          >
            <span className="h-1.5 w-12 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)]" />
          </button>
        </div>
      )}
      <div className="absolute end-3 top-3 z-3 flex gap-2">
        {query.data && !phone && (
          <RoundButton label={t(full ? 'panel.less' : 'panel.more')} onClick={() => resize(!full)}>
            {full ? <Minimize2 aria-hidden className="size-5" /> : <Maximize2 aria-hidden className="size-5" />}
          </RoundButton>
        )}
        <RoundButton label={t('place.close')} onClick={close}><X aria-hidden className="size-5" /></RoundButton>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain short:flex-none short:overflow-visible">{content}</div>
      {query.data && (
        <div className="flex flex-wrap justify-center gap-2 border-t border-line-subtle bg-surface p-3 text-sm *:max-w-96">
          <button
            type="button" aria-expanded={full} onClick={() => resize(!full)}
            className="inline-flex min-h-12 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-fill px-3 font-semibold text-on-fill hover:bg-fill-strong"
          >
            {full ? <ChevronDown aria-hidden className="size-5" /> : <ChevronUp aria-hidden className="size-5" />}
            {t(full ? 'panel.less' : 'panel.more')}
          </button>
          <button
            type="button" onClick={() => { if (docked || (!wide && !phone)) resize(false); setAssistantOpen(true); }}
            className="inline-flex min-h-12 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-accent bg-surface px-2.5 font-semibold text-accent hover:bg-accent-soft"
          >
            <MessageCircleQuestion aria-hidden className="size-5 shrink-0" />{t('panel.ask')}
          </button>
        </div>
      )}
    </section>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button" aria-label={label} title={label} onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full bg-surface text-ink shadow-control hover:bg-canvas"
    >
      {children}
    </button>
  );
}

/** Dragging the top of the sheet makes it larger or smaller, and closes it. Its buttons do the same without a gesture (WCAG 2.5.7). */
function useSheetDrag(panel: React.RefObject<HTMLElement | null>, { up, down }: { up: () => void; down: () => void }) {
  const start = useRef<number | null>(null);
  const end = (event: PointerEvent, finished: boolean) => {
    if (start.current === null) return;
    const moved = event.clientY - start.current;
    start.current = null;
    if (panel.current) panel.current.style.translate = '';
    if (finished && moved < -40) up();
    else if (finished && moved > 60) down();
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => { start.current = event.clientY; },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (start.current === null) return;
      const moved = event.clientY - start.current;
      // Only once it is a drag: capturing at once would take the press away from the button.
      if (Math.abs(moved) > 6 && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
      if (panel.current) panel.current.style.translate = `0 ${Math.max(-24, moved)}px`;
    },
    onPointerUp: (event: PointerEvent) => end(event, true),
    onPointerCancel: (event: PointerEvent) => end(event, false),
  };
}

/**
 * Selects the place on the map while its panel is open, and moves the map only when the panel or the edge hides it,
 * so the person does not lose the area they were looking at. Opened from a link, the map goes to the place.
 */
function useShowOnMap(id: string) {
  const { map } = useMap();
  const { places, selectPlace, focusPlace } = usePlaces();
  const location = useLocation();
  const direct = useRef((location.state as { mapKey?: string } | null)?.mapKey === undefined);
  const moved = useRef(false);
  const before = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const position = places.find((p) => p.id === id)?.position;
  const known = position !== undefined;

  useEffect(() => {
    if (!known) return;
    selectPlace(id);
  }, [known, id, selectPlace]);
  useEffect(() => () => selectPlace(null), [selectPlace]);

  useEffect(() => {
    if (!map || !known || moved.current) return;
    // After the panel has its size, which says what it covers.
    const frame = requestAnimationFrame(() => {
      moved.current = true;
      const center: [number, number] = [position.longitude, position.latitude];
      const far = map.getZoom() < 10; // Whole regions on screen: too far to see where the place is.
      if (direct.current && map.getZoom() < 13) focusPlace(id);
      else if (far || !isInView(map, center)) {
        before.current = { center: map.getCenter().toArray(), zoom: map.getZoom() };
        map.easeTo({ center, offset: visibleOffset(map), ...(far && { zoom: 13 }) });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [map, known, id, position, focusPlace]);

  // Closing puts the map back where it was before the panel moved it, unless the person has moved it since.
  useEffect(() => {
    if (!map) return;
    const onMove = (event: { originalEvent?: unknown }) => { if (event.originalEvent) before.current = null; };
    map.on('movestart', onMove);
    return () => {
      map.off('movestart', onMove);
      if (before.current && window.location.pathname === '/') map.easeTo(before.current);
      before.current = null;
    };
  }, [map]);
}

/** Puts the focus on the place's name when the panel opens, so screen readers start there, and names the browser tab after it. */
function useFocusOnMount<T extends HTMLElement>(title: string, focus = true) {
  const { t } = useTranslation();
  const ref = useRef<T>(null);
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true });
  }, [title]); // Only when it appears: `focus` is read then, not followed.
  useEffect(() => {
    document.title = t('page.documentTitle', { name: title });
    return () => { document.title = t('app.title'); };
  }, [t, title]);
  return ref;
}

function Message({ titleId, title, text, children }: { titleId: string; title: string; text: string; children?: ReactNode }) {
  const heading = useFocusOnMount<HTMLHeadingElement>(title);
  return (
    <div className="p-5 pt-16">
      <h2 id={titleId} ref={heading} tabIndex={-1} className="mb-2 text-xl font-bold">{title}</h2>
      <p className="mb-4 text-ink-muted">{text}</p>
      {children}
    </div>
  );
}

/** What was checked, and by whom. A place that nobody visited says so, and is not called inaccessible. */
function StatusNotice({ place, details }: { place: Place; details: PlaceDetails | undefined }) {
  const { t } = useTranslation();
  const Icon = place.verified ? BadgeCheck : Store;
  return (
    <div className={cx('flex gap-2.5 rounded-2xl p-3 text-sm', place.verified ? 'bg-accent-soft text-accent-ink' : 'bg-listed-soft text-listed-ink')}>
      <Icon aria-hidden className="size-5.5 shrink-0" />
      <div>
        <p className="font-bold">{t(place.verified ? 'status.verified' : 'status.listed')}</p>
        <p>
          {!place.verified ? t('status.listedNote')
            : t(details?.verified_by ? `status.by.${details.verified_by}` : 'status.byTeam')}
        </p>
      </div>
    </div>
  );
}

function Profile({ place, details, full, titleId, takeFocus }: { place: Place; details: PlaceDetails | undefined; full: boolean; titleId: string; takeFocus: boolean }) {
  const { t } = useTranslation();
  const heading = useFocusOnMount<HTMLHeadingElement>(place.name, takeFocus);
  const photos = usePlacePhotos(place.id);
  const { preferences } = usePreferences();
  const caption = photos[0] ? t('photos.by', { name: photos[0].author }) : t(illustrationPhoto(place) ? 'photos.illustration' : 'photos.none');
  return (
    <article>
      <figure className="relative">
        <PlaceCover place={place} photo={photos[0]} className={full ? 'h-56 max-sm:h-44 short:h-24' : 'h-44 max-sm:h-32 short:h-20'} />
        <figcaption className="absolute start-3 bottom-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">{caption}</figcaption>
      </figure>
      <div className={cx('grid gap-5 p-5 max-sm:p-4', full && 'mx-auto max-w-6xl @3xl:px-8')}>
        <header className="grid gap-1.5">
          <h2 id={titleId} ref={heading} tabIndex={-1} className={cx('leading-tight font-bold', full ? 'text-2xl @2xl:text-3xl' : 'text-xl')}><bdi>{place.name}</bdi></h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Rating details={details} />
            <span className="text-sm text-ink-muted">{categoryLabel(t, place.category)}</span>
            {place.is_sample && (
              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink-muted px-2 py-0.5 text-xs font-semibold">
                <FlaskConical aria-hidden className="size-3.5 shrink-0" />{t('page.sampleBadge')}
              </span>
            )}
          </p>
          <p className="flex items-start gap-1.5 text-sm"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" /><span dir="auto">{details?.address ?? place.city}</span></p>
        </header>
        {full && details ? <FullProfile place={details} photos={photos} /> : (
          <>
            <StatusNotice place={place} details={details} />
            {hasPreferences(preferences) && (
              <section className="rounded-2xl bg-canvas p-3">
                <h3 className="mb-1 text-sm font-bold">{t('match.why')}</h3>
                <MatchReasons place={place} />
              </section>
            )}
            {details ? <AccessSection place={place} criteria={details.criteria} declared={details.declared} full={false} /> : <p role="status" className="text-ink-muted">{t('page.loading')}</p>}
            {details && (
              <>
                <section aria-labelledby={`${titleId}-reviews`} className="grid gap-3 border-t border-line-subtle pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id={`${titleId}-reviews`} className="font-bold">{t('reviewsSection.title')}</h3>
                    <Rating details={details} />
                  </div>
                  {isSampleListing(place.id)
                    ? <p className="text-sm text-ink-muted">{t('reviewsSection.sampleListing')}</p>
                    : <><VisitorFeedback feedback={details.accessibility_feedback} /><ReviewsSection placeId={place.id} reviewCount={details.review_count} averageStars={details.average_stars} short /></>}
                </section>
                <BusinessSummary details={details} />
              </>
            )}
          </>
        )}
      </div>
    </article>
  );
}

/** What the business says, in short. "See more" opens the rest there: the whole text, the phone and the offers. */
function BusinessSummary({ details }: { details: PlaceDetails }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <section className="grid gap-2 border-t border-line-subtle pt-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-bold">{t('panel.section.business')}</h3><SourceTag source="business" /></div>
      {details.description && <p dir="auto" className={open ? '' : 'line-clamp-2'}>{details.description}</p>}
      {open && (
        <div className="reveal grid gap-3">
          <p className="flex items-center gap-2">
            <Phone aria-hidden className="size-5 shrink-0 text-accent" /><span className="sr-only">{t('infoSection.phone')}</span>
            {details.phone
              ? <a href={`tel:${details.phone.replace(/\s/g, '')}`} dir="ltr" className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">{details.phone}</a>
              : t('infoSection.noPhone')}
          </p>
          <PromoSection codes={details.promo_codes} />
        </div>
      )}
      <MoreButton open={open} onToggle={() => setOpen(!open)} about={t('panel.section.business')} className="-ms-2" />
    </section>
  );
}

const SECTIONS = ['access', 'visitors', 'business'] as const;

function FullProfile({ place, photos }: { place: PlaceDetails; photos: { url: string; author: string }[] }) {
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  const jump = (section: (typeof SECTIONS)[number]) => {
    const heading = document.getElementById(`profile-${section}`);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  };
  return (
    <>
      <nav aria-label={t('panel.sections')} className="sticky top-0 z-1 -mx-5 flex gap-2 overflow-x-auto border-b border-line-subtle bg-surface py-2 ps-5 pe-32 max-sm:-mx-4 max-sm:ps-4 max-sm:pe-16 max-sm:pt-5 short:static">
        {SECTIONS.map((section) => (
          <button
            key={section} type="button" onClick={() => jump(section)}
            className="min-h-11 shrink-0 cursor-pointer rounded-full bg-canvas px-4 text-sm max-sm:px-3 font-semibold hover:bg-brand-100"
          >
            {t(`panel.section.${section}`)}
          </button>
        ))}
      </nav>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <StatusNotice place={place} details={place} />
        {hasPreferences(preferences) && (
          <section className="rounded-2xl bg-canvas p-3">
            <h3 className="mb-1 text-sm font-bold">{t('match.why')}</h3>
            <MatchReasons place={place} />
          </section>
        )}
      </div>

      <ProfileSection id="access" source={place.verified ? 'verified' : 'business'} title={t('panel.section.access')} note={t(place.verified ? 'access.note' : 'access.noteListed')}>
        <AccessSection place={place} criteria={place.criteria} declared={place.declared} full />
      </ProfileSection>

      <ProfileSection id="visitors" source="visitors" title={t('reviewsSection.title')} note={t('reviewsSection.starsNote')}>
        {photos.length > 0 && (
          <ul aria-label={t('photos.title')} className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @4xl:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.url}><img src={photo.url} loading="lazy" alt={t('reviewsSection.imageAlt', { name: photo.author })} className="aspect-4/3 w-full rounded-2xl object-cover" /></li>
            ))}
          </ul>
        )}
        {isSampleListing(place.id)
          ? <p className="rounded-2xl bg-canvas p-3.5">{t('reviewsSection.sampleListing')}</p>
          : <><VisitorFeedback feedback={place.accessibility_feedback} /><ReviewsSection placeId={place.id} reviewCount={place.review_count} averageStars={place.average_stars} /></>}
      </ProfileSection>

      {/* Last: what the business says must not come between the assessment and the visitors' experience. */}
      <ProfileSection id="business" source="business" title={t('panel.section.business')} note={t('businessSection.note')}>
        {/* Texts from the API keep their own direction (dir="auto"), whatever the interface language. */}
        {place.description && <p dir="auto" className="text-lg">{place.description}</p>}
        <dl className="grid gap-3 @lg:grid-cols-2">
          <div className="rounded-2xl bg-canvas p-3.5">
            <dt className="flex items-center gap-2 text-sm text-ink-muted"><MapPin aria-hidden className="size-5 shrink-0 text-accent" />{t('infoSection.address')}</dt>
            <dd dir="auto" className="mt-1">{place.address}</dd>
          </div>
          <div className="rounded-2xl bg-canvas p-3.5">
            <dt className="flex items-center gap-2 text-sm text-ink-muted"><Phone aria-hidden className="size-5 shrink-0 text-accent" />{t('infoSection.phone')}</dt>
            <dd className="mt-1">
              {place.phone
                ? <a href={`tel:${place.phone.replace(/\s/g, '')}`} dir="ltr" className="inline-flex min-h-6 items-center font-semibold text-accent underline underline-offset-4">{place.phone}</a>
                : t('infoSection.noPhone')}
            </dd>
          </div>
        </dl>
        <PromoSection codes={place.promo_codes} />
      </ProfileSection>
    </>
  );
}

/** One part of the profile for each origin of the information: our visit, the business, the visitors. */
function ProfileSection({ id, source, title, note, children }: { id: (typeof SECTIONS)[number]; source: 'verified' | 'business' | 'visitors'; title: string; note: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`profile-${id}`} className="grid gap-4 border-b border-line-subtle pb-6 last:border-b-0">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={`profile-${id}`} tabIndex={-1} className="scroll-mt-20 text-xl font-bold">{title}</h3>
          <SourceTag source={source} />
        </div>
        <p className="mt-1 text-sm text-ink-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}
