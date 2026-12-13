import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { TicketPercent } from 'lucide-react';
import { Button, ScoreSummary } from '@dauphine-ey/ui';
import { NEEDS } from '../data/scores';
import { useTranslation } from '@dauphine-ey/i18n';
import { categoryLabel } from '../data/category';
import { usePlaces } from './PlacesContext';
import { openerFor, placeMarkerButton, rememberOpener } from './returnTo';

/**
 * Short card for the open place: name, then the overall score always with the three need scores
 * (CONTEXT.md 5.3), and a link to the establishment page. It shows again when coming back from that page.
 */
export function PlaceCard() {
  const { t } = useTranslation();
  const { places, selectedId, selectPlace } = usePlaces();
  const place = places.find((p) => p.id === selectedId);
  const heading = useRef<HTMLHeadingElement>(null);
  const pageLink = useRef<HTMLAnchorElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const { key } = useLocation();
  // Back from the establishment page: the focus goes where it was, not to the card's title.
  const [arrival] = useState(() => openerFor(key));
  // The place whose card shows on arrival; cleared as soon as another place, or none, is open.
  const arrivalPlace = useRef(arrival && arrival.from !== 'list' ? arrival.placeId : null);

  // Move focus into the card when a place opens, and remember what opened it.
  useEffect(() => {
    // Only for the card shown on arrival, never for a place opened later. Safe to run twice (StrictMode).
    if (place && place.id === arrivalPlace.current) {
      if (arrival?.from === 'card') pageLink.current?.focus();
      return; // From a marker, the map screen gives the focus back to it.
    }
    arrivalPlace.current = null;
    if (!place) return;
    const active = document.activeElement;
    // When nothing had the focus (the card was opened for the person, by the assistant), it sits on <body>.
    opener.current = active instanceof HTMLElement && active !== document.body && active !== heading.current ? active : null;
    heading.current?.focus();
  }, [place]);

  if (!place) return null;

  const close = () => {
    // Back to what opened the card, or to the place's marker (or its group) when that is gone.
    const back = opener.current?.isConnected
      ? opener.current
      : placeMarkerButton(place.id);
    selectPlace(null);
    back?.focus();
  };

  return (
    // Phones: across the bottom, above the chat bubble. Wider screens: beside the map controls. Always
    // above the map's credits, which must stay visible (Q-02).
    <section
      aria-labelledby="place-card-title"
      onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      className="pointer-events-auto absolute start-[14px] end-[14px] bottom-[max(90px,var(--spacing-map-credits))] z-3 max-h-[calc(100dvh-260px)] overflow-y-auto sm:end-auto sm:start-[72px] sm:bottom-map-credits sm:max-h-[calc(100dvh-180px-var(--spacing-map-credits))] sm:w-[min(380px,calc(100%-170px))] rounded-2xl border border-line-subtle bg-surface p-4 text-ink shadow-control"
    >
      <h2 id="place-card-title" ref={heading} tabIndex={-1} className="text-lg font-semibold">{place.name}</h2>
      <p className="mb-3 text-sm text-ink-muted">{categoryLabel(t, place.category)} · {place.city}</p>
      {place.is_sample && (
        <p className="mb-3 inline-block rounded-md bg-canvas px-2 py-0.5 text-xs font-medium text-ink-muted">{t('place.sample')}</p>
      )}
      {/* One column: the shared summary switches to two by screen width, too narrow inside this card. */}
      <ScoreSummary
        className="[&_ul]:grid-cols-1"
        overall={place.scores.overall}
        needs={Object.fromEntries(NEEDS.map((n) => [n, place.scores[n]])) as Record<(typeof NEEDS)[number], number>}
      />
      {place.promo_codes.length > 0 && (
        <ul aria-label={t('promoSection.title')} className="mt-4 grid gap-2">
          {place.promo_codes.map((promo) => (
            <li key={promo.id} className="flex items-start gap-2 rounded-xl border-2 border-dashed border-brand-700 px-3 py-2 text-sm">
              <TicketPercent aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-700" />
              <span>
                <span dir="ltr" className="font-mono font-bold">{promo.code}</span>{' '}
                <bdi>{promo.description}</bdi>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          ref={pageLink} to={`/place/${place.id}`} onClick={() => rememberOpener(key, { placeId: place.id, from: 'card' })}
          className="inline-flex min-h-11 items-center rounded-xl bg-brand-700 px-4 font-medium text-white hover:bg-brand-800"
        >
          {t('place.openPage')}
        </Link>
        <Button variant="secondary" onPress={close}>{t('place.close')}</Button>
      </div>
    </section>
  );
}
