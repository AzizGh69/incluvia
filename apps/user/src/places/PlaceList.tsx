import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { LngLatBounds } from 'maplibre-gl';
import { useTranslation } from '@dauphine-ey/i18n';
import { ScoreBadge, useUi } from '@dauphine-ey/ui';
import { SCORE_KEYS } from '../data/scores';
import { useMap } from '../map/MapContext';
import { usePlaces } from './PlacesContext';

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
 * cannot use a map, such as screen reader users. Each name links to the establishment page; the map
 * moves to the place behind it, so going back shows the place on the map.
 */
export function PlaceList({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const { places, focusPlace } = usePlaces();
  const bounds = useVisibleBounds();
  const visible = bounds ? places.filter((p) => bounds.contains([p.position.longitude, p.position.latitude])) : [];

  return (
    <section
      aria-labelledby="place-list-title"
      className="pointer-events-auto min-h-0 flex-1 overflow-y-auto rounded-2xl bg-surface p-4 text-ink shadow-control"
    >
      <h2 id="place-list-title" className="mb-3 text-lg font-semibold">{t('list.title', { count: visible.length, n: formatNumber(visible.length) })}</h2>
      {visible.length === 0 && <p className="text-ink-muted">{t('list.empty')}</p>}
      <ul className="grid gap-3">
        {visible.map((place) => (
          <li key={place.id} className="rounded-xl border border-line-subtle p-3">
            <h3 className="font-semibold">
              <Link
                to={`/place/${place.id}`} onClick={() => { focusPlace(place.id); onOpen(); }}
                className="inline-flex min-h-11 items-center text-start text-brand-700 underline underline-offset-4 hover:text-brand-900"
              >
                {place.name}
              </Link>
            </h3>
            <p className="text-sm text-ink-muted">
              {place.category} · {place.city}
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
