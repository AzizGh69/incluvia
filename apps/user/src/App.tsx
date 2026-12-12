import { useEffect, useRef, type RefObject } from 'react';
import { ResetMapButton } from './assistant/MapChanges';
import { Navigate, Route, Routes, useLocation, useMatch } from 'react-router';
import { useTranslation } from '@dauphine-ey/i18n';
import { LoginPage } from './auth/LoginPage';
import { SignUpPage } from './auth/SignUpPage';
import { AccountButton } from './components/AccountButton';
import { ChatBubble } from './components/ChatBubble';
import { LanguageSelect } from './components/LanguageSelect';
import { Legend } from './components/Legend';
import { MapControls } from './components/MapControls';
import { PlacesError } from './components/PlacesError';
import { ViewSwitch } from './components/ViewSwitch';
import { mapFrameBox } from './map/mapFrame';
import { MapView } from './map/MapView';
import { PlacePage } from './place-page/PlacePage';
import { MyNeedSelect } from './places/MyNeedSelect';
import { PlaceCard } from './places/PlaceCard';
import { PlaceList } from './places/PlaceList';
import { PlaceMarkers } from './places/PlaceMarkers';
import { PlacesProvider, usePlaces } from './places/PlacesContext';
import { InstallButton } from './pwa/InstallButton';
import { OfflineBanner } from './pwa/OfflineBanner';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { openerFor, placeMarkerButton } from './places/returnTo';
import { loadMyNeed } from './places/useMyNeed';
import { useView } from './places/useView';

/**
 * The map stays mounted on every route: the establishment page (/place/:id) opens over it. So going
 * back, with the page's link or the phone's back button, finds the map as it was: same place, zoom,
 * open place and chosen need.
 */
export function App() {
  const root = useRef<HTMLElement>(null);
  // The view is in the address (`/?view=list`), so going back from a place finds the list again.
  const [view] = useView();
  // The establishment, login and sign-up pages cover the map, which stays mounted underneath.
  const onPlacePage = useMatch('/place/:id') !== null;
  const onLogin = useMatch('/login') !== null;
  const onSignUp = useMatch('/signup') !== null;
  const covered = onPlacePage || onLogin || onSignUp;

  return (
    // Installed on a phone, the app is drawn under the notch and the rounded corners (viewport-fit=cover):
    // the safe-area margins keep the map, its credits ("© Esri"), the controls and the bubble clear of them.
    <main
      ref={root}
      className="flex h-dvh flex-col overflow-hidden bg-brand-night pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      {/* Above the map, not over it: they never cover the banner, the credits or a field. */}
      <OfflineBanner />
      <UpdatePrompt />
      <div data-map-frame className="relative min-h-0 flex-1">
        <MapView inert={view === 'list' || covered} hideLoading={covered}>
          <PlacesProvider initialNeed={loadMyNeed}>
            <PlaceMarkers />
            <Routes>
              <Route index element={<MapScreen root={root} />} />
              <Route path="place/:id" element={<PlacePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignUpPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            {/* The assistant is not offered while logging in: its bubble would cover the form on a phone. */}
            {!onLogin && !onSignUp && <ChatBubble />}
          </PlacesProvider>
        </MapView>
      </div>
    </main>
  );
}

/** Everything over the map at /: banner, controls and legend, or the list view, and the open place's card. */
function MapScreen({ root }: { root: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const [view, setView] = useView();
  const { key } = useLocation();
  const header = useRef<HTMLElement>(null);
  useHeaderBottom(header);

  // Back from a page opened from a marker: the focus returns to that marker (the list and the card
  // handle their own links). Runs after the card's own effect, which leaves the focus alone then.
  useEffect(() => {
    const opener = openerFor(key);
    if (opener?.from === 'marker') placeMarkerButton(opener.placeId)?.focus();
  }, [key]);

  return (
    <>
      {/* Clicks pass through the gaps, so the map can still be dragged. */}
      {/* At the bottom, room for the bubble and the map credits, and on a phone for the open assistant sheet. */}
      <div className="pointer-events-none absolute inset-0 z-2 flex flex-col gap-3 px-[14px] pt-[10px] pb-[max(96px,var(--spacing-map-credits))] max-sm:pb-[max(96px,var(--chat-cover,0px),var(--spacing-map-credits))]">
        <header ref={header} className="pointer-events-auto rounded-[10px] border border-white/18 bg-linear-120 from-brand-night via-brand-deep via-48% to-brand-teal px-4 py-2.5 text-white shadow-control">
          {/* On a phone, the language and the view switch go on their own line under the title, so neither is cut. */}
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div>
              <h1 className="text-[17px] font-bold">{t('app.title')}</h1>
              <p className="mt-0.5 text-[13px] opacity-85 max-[760px]:hidden">{t('app.subtitle')}</p>
            </div>
            <div className="flex items-center gap-2 max-[480px]:w-full max-[480px]:justify-between">
              <LanguageSelect />
              <AccountButton />
              <ViewSwitch />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/18 pt-2">
            <MyNeedSelect />
            <button
              type="button" aria-pressed={view === 'list'} onClick={() => setView(view === 'list' ? 'map' : 'list')}
              className="h-11 shrink-0 cursor-pointer rounded-lg border border-white/40 px-4 font-semibold text-white hover:bg-white/14 aria-pressed:bg-white aria-pressed:text-brand-night"
            >
              {t('view.list')}
            </button>
          </div>
        </header>
        <PlacesError />
        <AssistantNotice />
        {view === 'map' ? (
          <div className="flex items-start justify-between gap-3">
            <MapControls fullscreenTarget={root} />
            <div className="grid justify-items-end gap-2">
              <Legend />
              <InstallButton />
            </div>
          </div>
        ) : (
          <PlaceList />
        )}
      </div>
      {view === 'map' && <PlaceCard />}
    </>
  );
}

/** While the assistant's actions change the map or the list, says so, with the way back (CONTEXT.md 8.9). */
function AssistantNotice() {
  const { t } = useTranslation();
  const { highlightedIds, filters } = usePlaces();
  if (highlightedIds === null && filters === null) return null;
  return (
    // On a phone the open assistant sheet covers this place, and has the same button.
    <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 self-start rounded-xl bg-surface px-3 py-1.5 text-sm text-ink shadow-control max-sm:in-data-chat-open:hidden">
      <span>{t('assistant.map.changed')}</span>
      <ResetMapButton />
    </div>
  );
}

/**
 * Tells the assistant panel where the map screen's header ends (`--map-header-bottom`), so the panel
 * stops under it and never covers its fields (language, "Mon besoin").
 */
function useHeaderBottom(header: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    // From the top of the map's frame, so a notice shown above it does not change it.
    const update = () => root.style.setProperty('--map-header-bottom', `${Math.ceil(element.getBoundingClientRect().bottom - mapFrameBox().top)}px`);
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--map-header-bottom');
    };
  }, [header]);
}
