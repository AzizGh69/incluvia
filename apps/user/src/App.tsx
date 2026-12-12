import { useRef, useState } from 'react';
import { UiProvider, uiStrings, type UiStrings } from '@dauphine-ey/ui';
import { ChatBubble } from './components/ChatBubble';
import { Legend } from './components/Legend';
import { MapControls } from './components/MapControls';
import { ViewSwitch } from './components/ViewSwitch';
import { MapView } from './map/MapView';
import { MyNeedSelect } from './places/MyNeedSelect';
import { PlaceCard } from './places/PlaceCard';
import { PlaceList } from './places/PlaceList';
import { PlaceMarkers } from './places/PlaceMarkers';
import { PlacesProvider } from './places/PlacesContext';
import { loadMyNeed } from './places/useMyNeed';
import { TEXTS } from './texts';

/** The shared components use the app's names for the scores, so every screen says the same. */
const UI_STRINGS: UiStrings = { ...uiStrings.fr, overall: TEXTS.scores.overall, needs: TEXTS.scores.needs };

/** The map of Tunisia with sample places, or the same places as a list. */
export function App() {
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<'map' | 'list'>('map');

  return (
    <UiProvider locale="fr" strings={UI_STRINGS}>
      <main ref={root} className="relative h-dvh overflow-hidden bg-brand-night">
        <MapView inert={view === 'list'}>
          <PlacesProvider initialNeed={loadMyNeed}>
            <PlaceMarkers />
            {/* Everything over the map. Clicks pass through the gaps, so the map can still be dragged. */}
            <div className="pointer-events-none absolute inset-0 z-2 flex flex-col gap-3 px-[14px] pt-[10px] pb-[96px]">
              <header className="pointer-events-auto rounded-[10px] border border-white/18 bg-linear-120 from-brand-night via-brand-deep via-48% to-brand-teal px-4 py-2.5 text-white shadow-control">
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <div>
                    <h1 className="text-[17px] font-bold">{TEXTS.app.title}</h1>
                    <p className="mt-0.5 text-[13px] opacity-85 max-[760px]:hidden">{TEXTS.app.subtitle}</p>
                  </div>
                  <ViewSwitch />
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/18 pt-2">
                  <MyNeedSelect />
                  <button
                    type="button" aria-pressed={view === 'list'} onClick={() => setView(view === 'list' ? 'map' : 'list')}
                    className="h-11 shrink-0 cursor-pointer rounded-lg border border-white/40 px-4 font-semibold text-white hover:bg-white/14 aria-pressed:bg-white aria-pressed:text-brand-night"
                  >
                    {TEXTS.view.list}
                  </button>
                </div>
              </header>
              {view === 'map' ? (
                <div className="flex items-start justify-between gap-3">
                  <MapControls fullscreenTarget={root} />
                  <Legend />
                </div>
              ) : (
                <PlaceList onOpen={() => setView('map')} />
              )}
            </div>
            {view === 'map' && <PlaceCard />}
            <ChatBubble />
          </PlacesProvider>
        </MapView>
      </main>
    </UiProvider>
  );
}
