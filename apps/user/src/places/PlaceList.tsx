import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { LngLatBounds } from 'maplibre-gl';
import { useTranslation } from '@dauphine-ey/i18n';
import { categoryLabel } from '../data/category';
import { ScoreBadge, useUi } from '@dauphine-ey/ui';
import { SCORE_KEYS } from '../data/scores';
import { useMap } from '../map/MapContext';
import { usePlaces } from './PlacesContext';
import { openerFor, rememberOpener } from './returnTo';

/** The area the map shows, kept up to date when the map moves. */
function useVisibleBounds(): LngLatBounds | null {
  const { map } = useMap();
  const [bounds, setBounds] = useState<LngLatBounds | null>(() => map?.getBounds() ?? null);
  useEffect(() => {
    if (!map) return;
    const update = () => setBounds(map.getBounds());
    update();
    map.on('moveend', update);
    return () => { map.off('moveend', update); };
  }, [map]);
  return bounds;
}

/**
 * List view (proposed in issue #2): the same places as the map, in the area it shows, for people who
 * cannot use a map, such as screen reader users. Each name links to the establishment page. The map
 * does not move behind it, so the list keeps the same places: going back finds the list as it was,
 * at the same scroll position, with the focus on the place just opened. Places are never grouped here.
 * The assistant's actions apply here too: its filters hide the same places, and the places it shows
 * replace the area (CONTEXT.md 8.9: the same information is available without the map).
 */
export function PlaceList() {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const { shownPlaces, highlightedIds } = usePlaces();
  const bounds = useVisibleBounds();
  // Places put forward by the assistant (show_places) are the whole list, in its order, like on the map.
  const visible = highlightedIds
    ? highlightedIds.map((id) => shownPlaces.find((p) => p.id === id)).filter((p) => p !== undefined)
    : bounds ? shownPlaces.filter((p) => bounds.contains([p.position.longitude, p.position.latitude])) : [];
  const { key } = useLocation();
  const scroller = useRef<HTMLElement>(null);

  useEffect(() => {
    const opener = openerFor(key);
    if (opener?.from !== 'list' || !scroller.current) return;
    scroller.current.scrollTop = opener.scrollTop ?? 0;
    scroller.current.querySelector<HTMLElement>(`[data-place-link="${opener.placeId}"]`)?.focus({ preventScroll: true });
  }, [key]);

  return (
    <section
      ref={scroller} aria-labelledby="place-list-title"
      // On a large screen the open assistant panel is beside the list, at the end: the list stays clear of it.
      className="pointer-events-auto min-h-0 flex-1 overflow-y-auto rounded-2xl bg-surface p-4 text-ink shadow-control sm:me-[max(0px,calc(var(--chat-inline,0px)-14px))]"
    >
      <h2 id="place-list-title" className="mb-3 text-lg font-semibold">{t(highlightedIds ? 'list.shown' : 'list.title', { count: visible.length, n: formatNumber(visible.length) })}</h2>
      {visible.length === 0 && <p className="text-ink-muted">{t('list.empty')}</p>}
      <ul className="grid gap-3">
        {visible.map((place) => (
          <li key={place.id} className="rounded-xl border border-line-subtle p-3">
            <h3 className="font-semibold">
              <Link
                to={`/place/${place.id}`} data-place-link={place.id} state={{ fromList: true }}
                onClick={() => rememberOpener(key, { placeId: place.id, from: 'list', scrollTop: scroller.current?.scrollTop ?? 0 })}
                className="inline-flex min-h-11 items-center text-start text-brand-700 underline underline-offset-4 hover:text-brand-900"
              >
                {place.name}
              </Link>
            </h3>
            <p className="text-sm text-ink-muted">
              {categoryLabel(t, place.category)} · {place.city}
              {place.is_sample && <> · {t('place.sample')}</>}
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {SCORE_KEYS.map((key) => (
                <li key={key} className="flex items-center gap-1.5 text-sm">
                  {/* The badge reads the need's name itself, so the visible name is hidden from screen readers. */}
                  <span aria-hidden>{key === 'overall' ? strings.overall : strings.needs[key]}</span>
                  <ScoreBadge score={place.scores[key]} need={key} size="sm" />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
