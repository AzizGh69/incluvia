import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { rememberOpener, type Opener } from './returnTo';

/**
 * Opening and closing a place. The panel has its own address (/place/:id), so a place can be shared and the back
 * button closes it, but the map stays the same page: going from place to place replaces the address, so closing
 * always returns to the map in one step.
 */
interface PlaceState {
  /** The map's own entry in the history, which is just before this one. */
  mapKey?: string;
}

const isPlace = (pathname: string) => pathname.startsWith('/place/');

export function usePlaceNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { key, pathname, search } = location;
  const mapKey = (location.state as PlaceState | null)?.mapKey;

  const openPlace = useCallback((id: string, opener: Omit<Opener, 'placeId'>) => {
    const target = { pathname: `/place/${id}`, search };
    if (isPlace(pathname)) {
      if (mapKey) rememberOpener(mapKey, { ...opener, placeId: id });
      void navigate(target, { replace: true, state: mapKey ? { mapKey } : null });
    } else {
      rememberOpener(key, { ...opener, placeId: id });
      void navigate(target, { state: { mapKey: key } satisfies PlaceState });
    }
  }, [navigate, key, pathname, search, mapKey]);

  /** Back to the map as it was. Opened from a link, the map takes the place's entry in the history instead. */
  const closePlace = useCallback((id: string) => {
    if (mapKey) void navigate(-1);
    else void navigate({ pathname: '/', search }, { replace: true, state: { closedPlace: id } });
  }, [navigate, search, mapKey]);

  return { openPlace, closePlace };
}
