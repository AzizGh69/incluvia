import { useEffect, useRef, type RefObject } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useMatch } from 'react-router';
import { useTranslation } from '@dauphine-ey/i18n';
import { useShownAnswer } from './assistant/assistantLayout';
import { ResetMapButton } from './assistant/MapChanges';
import { LoginPage } from './auth/LoginPage';
import { SignUpPage } from './auth/SignUpPage';
import { ChatBubble } from './components/ChatBubble';
import { MapControls } from './components/MapControls';
import { PlacesError } from './components/PlacesError';
import { Splash } from './components/LoadingScreen';
import { Onboarding } from './components/Onboarding';
import { PreferencesPanel } from './components/PreferencesPanel';
import { CategoryChips, TopBar } from './components/TopBar';
import { WIDE, useMedia } from './components/useMedia';
import { useMap } from './map/MapContext';
import { MapView } from './map/MapView';
import { PlacePanel } from './place-page/PlacePanel';
import { PlaceList } from './places/PlaceList';
import { PlaceMarkers } from './places/PlaceMarkers';
import { PlacePreview } from './places/PlacePreview';
import { PreferencesProvider, usePreferences } from './places/preferences';
import { PreviewProvider, usePreview } from './places/preview';
import { PlacesProvider, usePlaces } from './places/PlacesContext';
import { governorateOf, GOVERNORATES } from './data/governorates';
import { openerFor, placeMarkerButton } from './places/returnTo';
import { useView } from './places/useView';
import { TrustPage } from './trust/TrustPage';

/**
 * The map is the page. Everything else floats over it: the search, the list, and the panel of a place (/place/:id).
 * The map stays mounted on every route, so opening and closing a place never loses the area, the zoom or the search.
 */
export function App() {
  const root = useRef<HTMLElement>(null);
  const [view] = useView();
  const wide = useMedia(WIDE);
  const placeOpen = useMatch('/place/:id') !== null;
  // Only the login, sign-up and trust pages cover the map. So does the list where there is no room for both.
  const onLogin = useMatch('/login') !== null;
  const onSignUp = useMatch('/signup') !== null;
  const onTrust = useMatch('/trust') !== null;
  const covered = onLogin || onSignUp || onTrust;
  const answering = useShownAnswer() !== null;

  return (
    <PreferencesProvider>
    <main ref={root} className="relative h-dvh overflow-hidden bg-canvas">
      <MapView inert={covered || (view === 'list' && !wide && !placeOpen && !answering)} hideLoading={covered}>
        <PlacesProvider>
          <PreviewProvider>
            <Routes>
              <Route element={<MapScreen root={root} />}>
                <Route index element={null} />
                <Route path="place/:id" element={<PlacePanel />} />
              </Route>
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignUpPage />} />
              <Route path="trust" element={<TrustPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            {/* The assistant waits under the login page: its conversation, and a message that was started, are there on return. */}
            <ChatBubble covered={covered} />
            <PlaceMarkers />
            <FirstView direct={placeOpen} />
            <PreferencesPanel />
            {/* Not over a shared place or the login: the questions wait for the map. */}
            <Splash>{!covered && !placeOpen && <Onboarding />}</Splash>
          </PreviewProvider>
        </PlacesProvider>
      </MapView>
    </main>
    </PreferencesProvider>
  );
}

/** The search, the filters, the controls, the list, and the open place. */
function MapScreen({ root }: { root: RefObject<HTMLElement | null> }) {
  const [view] = useView();
  const location = useLocation();
  const placeOpen = location.pathname.startsWith('/place/');
  const { hideNow } = usePreview();
  // The places of the assistant's answer are beside the map: the list, which would repeat them, gives its room.
  const answering = useShownAnswer() !== null;
  const header = useRef<HTMLElement>(null);
  const filters = useRef<HTMLDivElement>(null);
  useTopEdges(header, filters);

  // Back from a place: the focus returns to the marker it was opened from (the list handles its own links).
  useEffect(() => {
    if (placeOpen) return;
    const closed = (location.state as { closedPlace?: string } | null)?.closedPlace;
    const opener = openerFor(location.key);
    const id = opener ? (opener.from === 'marker' ? opener.placeId : undefined) : closed;
    if (!id) return;
    placeMarkerButton(id)?.focus({ preventScroll: true });
    hideNow(); // They have just seen this place.
  }, [location, placeOpen, hideNow]);

  return (
    <>
      <PlacePreview />
      {/* Clicks pass through the gaps, so the map can still be dragged. */}
      <div className="pointer-events-none absolute inset-0 z-3 flex flex-col p-3 short:p-2">
        <TopBar ref={header} placeOpen={placeOpen} />
        <div ref={filters} className="map-filters flex flex-col items-start gap-2">
          {/* Scrolls sideways when the buttons do not fit. The room around keeps their shadows and focus outlines whole. */}
          <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] max-sm:-mx-3 max-sm:max-w-screen short:hidden">
            <CategoryChips />
          </div>
          <PlacesError />
          <AssistantNotice />
        </div>
        <div className="map-controls-slot max-sm:in-data-chat-open:hidden"><MapControls fullscreenTarget={root} /></div>
        {view === 'list' && <PlaceList hidden={placeOpen || answering} />}
        <Outlet />
      </div>
    </>
  );
}

/**
 * Starts on the person's governorate, or on all the places. Then follows the governorate when it changes in the
 * preferences. A shared link keeps its own place.
 */
function FirstView({ direct }: { direct: boolean }) {
  const { map } = useMap();
  const { places, fitPlaces, moveMap } = usePlaces();
  const { governorate } = usePreferences().preferences;
  const shown = useRef<string | null | undefined>(direct ? governorate : undefined);
  useEffect(() => {
    if (!map || places.length === 0 || shown.current === governorate) return;
    const first = shown.current === undefined;
    shown.current = governorate;
    const here = places.filter((place) => governorate === null || governorateOf(place) === governorate);
    if (here.length > 0) fitPlaces(here, !first);
    else moveMap(GOVERNORATES.find((g) => g.name === governorate)!.center, 10);
  }, [map, places, fitPlaces, moveMap, governorate]);
  return null;
}

/** While the assistant's actions change the map or the list, says so, with the way back (CONTEXT.md 8.9). */
function AssistantNotice() {
  const { t } = useTranslation();
  const { highlightedIds, filters } = usePlaces();
  if (highlightedIds === null && filters === null) return null;
  return (
    // On a phone the open assistant sheet covers this place, and has the same button.
    <div className="pointer-events-auto ms-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-3 py-1.5 text-sm text-ink shadow-control max-sm:ms-0 max-sm:in-data-chat-open:hidden">
      <span>{t('assistant.map.changed')}</span>
      <ResetMapButton />
    </div>
  );
}

/** Tells the panels where the bar ends (`--bar-bottom`), and the map where the filters end (`--map-top`). */
function useTopEdges(header: RefObject<HTMLElement | null>, filters: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const bar = header.current?.getBoundingClientRect().bottom ?? 0;
      root.style.setProperty('--bar-bottom', `${Math.ceil(bar)}px`);
      root.style.setProperty('--map-top', `${Math.ceil(Math.max(bar, filters.current?.getBoundingClientRect().bottom ?? 0))}px`);
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    if (header.current) observer?.observe(header.current);
    if (filters.current) observer?.observe(filters.current);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--bar-bottom');
      root.style.removeProperty('--map-top');
    };
  }, [header, filters]);
}
