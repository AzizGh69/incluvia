import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { SearchX, Star } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, cx, useUi } from '@dauphine-ey/ui';
import { BusinessLink } from '../components/BusinessLink';
import { PreferencesButton } from '../components/PreferencesButton';
import { categoryLabel } from '../data/category';
import type { Place } from '../data/places';
import { establishmentQuery } from '../data/queries';
import { useMap } from '../map/MapContext';
import { seenArea } from '../map/visibleArea';
import { hasPreferences } from './matching';
import { MatchReasons } from './MatchReasons';
import { NeedLevels } from './NeedLevels';
import { PlaceCover } from './PlaceCover';
import { PlaceMore } from './PlaceMore';
import { usePlaces } from './PlacesContext';
import { usePreferences } from './preferences';
import { usePreview } from './preview';
import { Rating } from './Rating';
import { openerFor, rememberOpener } from './returnTo';
import { usePanelInset } from './usePanelInset';
import { VerifiedTag } from './VerifiedTag';

/** The area the map shows, kept up to date when the map moves. */
function useSeenArea() {
  const { map } = useMap();
  const [area, setArea] = useState(() => (map ? seenArea(map) : null));
  useEffect(() => {
    if (!map) return;
    const update = () => setArea(seenArea(map));
    update();
    map.on('moveend', update);
    return () => { map.off('moveend', update); };
  }, [map]);
  return area;
}

/**
 * The places as a list: beside the map on a wide screen, instead of it elsewhere. It is the full alternative for people
 * who cannot use a map, such as screen reader users: the same places, the same search, the same panel.
 * It shows the places of the area shown, or every result of a search. Places are never grouped here.
 * The assistant's actions apply here too (CONTEXT.md 8.9: the same information is available without the map).
 * `hidden` while a place's panel takes its room: it stays in the page, so it keeps its scroll position.
 */
export function PlaceList({ hidden = false }: { hidden?: boolean }) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { shownPlaces, highlightedIds, browse, matches, setBrowse, fitPlaces } = usePlaces();
  const { preferences } = usePreferences();
  const area = useSeenArea();
  const searching = browse.text.trim() !== '';
  // Places put forward by the assistant (show_places) are the whole list, in its order, like on the map.
  const visible = highlightedIds
    ? highlightedIds.map((id) => shownPlaces.find((p) => p.id === id)).filter((p) => p !== undefined)
    : searching ? shownPlaces
    : area ? shownPlaces.filter((p) => area.contains([p.position.longitude, p.position.latitude])) : [];
  // The best matches come first, wherever the map is. The others follow: they are never hidden.
  const best = highlightedIds || searching ? [] : matches.filter((match) => shownPlaces.some((p) => p.id === match.id));
  const others = visible.filter((p) => !best.includes(p));
  const { key } = useLocation();
  const scroller = useRef<HTMLElement>(null);
  usePanelInset(scroller, !hidden);

  useEffect(() => {
    const opener = openerFor(key);
    if (hidden || opener?.from !== 'list' || !scroller.current) return;
    scroller.current.scrollTop = opener.scrollTop ?? 0;
    scroller.current.querySelector<HTMLElement>(`[data-place-link="${opener.placeId}"]`)?.focus({ preventScroll: true });
  }, [key, hidden]);

  const title = highlightedIds ? 'list.shown' : searching ? 'list.found' : best.length > 0 ? 'list.others' : 'list.title';
  const row = (place: Place, matched = false) => (
    <PlaceRow
      key={place.id} place={place} matched={matched}
      onOpen={() => rememberOpener(key, { placeId: place.id, from: 'list', scrollTop: scroller.current?.scrollTop ?? 0 })}
    />
  );
  return (
    <section
      ref={scroller} aria-label={t('view.list')}
      className={cx('side-panel side-list pointer-events-auto overflow-y-auto overscroll-contain rounded-3xl bg-surface p-3 text-ink shadow-float', hidden && 'invisible')}
    >
      {best.length > 0 ? (
        <section aria-labelledby="matches-title" className="mb-4">
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <h2 id="matches-title" className="flex items-center gap-2 text-lg font-bold">
              <Star aria-hidden className="size-5 fill-star text-star" />{t('match.title')}
            </h2>
            <PreferencesButton variant="text" />
          </div>
          <ul className="grid gap-2.5 max-lg:sm:grid-cols-2">{best.map((place) => row(place, true))}</ul>
        </section>
      ) : !highlightedIds && !searching && (
        <div className="mb-4 grid justify-items-start gap-2 rounded-2xl bg-accent-soft p-3.5 text-accent-ink">
          <p className="font-semibold">{t(hasPreferences(preferences) ? 'match.none' : 'match.invite')}</p>
          <PreferencesButton variant="solid" />
        </div>
      )}
      <h2 id="place-list-title" className="px-1 pt-1 pb-2 font-bold">{t(title, { count: others.length, n: formatNumber(others.length) })}</h2>
      {others.length === 0 && (
        <div className="grid justify-items-center gap-3 px-4 py-6 text-center">
          <SearchX aria-hidden className="size-10 text-line" />
          <p className="text-ink-muted">{t(shownPlaces.length === 0 ? 'list.noMatch' : 'list.empty')}</p>
          {shownPlaces.length === 0
            ? <Button variant="secondary" onPress={() => setBrowse({ text: '', category: null })}>{t('search.clear')}</Button>
            : <Button variant="secondary" onPress={() => fitPlaces(shownPlaces)}>{t('map.reset')}</Button>}
        </div>
      )}
      <ul aria-labelledby="place-list-title" className="grid gap-2.5 max-lg:sm:grid-cols-2">{others.map((place) => row(place))}</ul>
      <BusinessLink className="mt-3" />
    </section>
  );
}

function PlaceRow({ place, matched, onOpen }: { place: Place; matched: boolean; onOpen: () => void }) {
  const { t } = useTranslation();
  const { preview, show, hide } = usePreview();
  const { key, search } = useLocation();
  const [card, seen] = useSeen<HTMLLIElement>();
  // The list of places has no rating: it is read for the cards that come on screen only.
  const { data } = useQuery({ ...establishmentQuery(place.id), enabled: seen });
  return (
    <li
      ref={card}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') show(place.id, 'list'); }} onPointerLeave={hide}
      onFocus={() => show(place.id, 'list')} onBlur={hide}
      className={cx(
        'relative grid grid-cols-[6rem_1fr] gap-x-3 rounded-2xl border p-2 transition-shadow motion-reduce:transition-none',
        preview?.id === place.id ? 'border-accent shadow-[inset_0_0_0_1px_var(--color-accent)]' : 'border-line-subtle',
      )}
    >
      <PlaceCover place={place} className="min-h-26 h-full rounded-xl" />
      <div className="grid min-w-0 flex-1 content-start gap-1 py-0.5">
        <h3 className="leading-snug font-bold">
          {/* The link covers the whole card, so the card is one large target. */}
          <Link
            to={{ pathname: `/place/${place.id}`, search }} state={{ mapKey: key }} data-place-link={place.id} onClick={onOpen} dir="auto"
            className="card-link after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:outline-none focus-visible:after:focus-ring"
          >
            {place.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">{categoryLabel(t, place.category)} · {place.city}</p>
        <p className="flex flex-wrap items-center gap-x-3"><Rating details={data} /><VerifiedTag verified={place.verified} /></p>
        {matched ? <MatchReasons place={place} /> : <NeedLevels place={place} />}
      </div>
      <PlaceMore place={place} />
    </li>
  );
}

/** Whether the element has come on screen, once. Where the browser cannot tell, it counts as seen. */
function useSeen<T extends HTMLElement>() {
  const element = useRef<T>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !element.current) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) setSeen(true); });
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [seen]);
  return [element, seen] as const;
}
