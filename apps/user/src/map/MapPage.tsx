import { useRef } from 'react';
import { Link } from 'react-router';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ChatBubble } from '../components/ChatBubble';
import { Legend } from '../components/Legend';
import { MapControls } from '../components/MapControls';
import { ViewSwitch } from '../components/ViewSwitch';
import { MapView } from './MapView';

/** The map of Tunisia with its controls. No establishments on it yet (issue #19): the list leads to them. */
export function MapPage() {
  const root = useRef<HTMLElement>(null);
  return (
    <main ref={root} className="relative h-dvh overflow-hidden bg-brand-night">
      <MapView>
        <header className="absolute start-[14px] end-[14px] top-[10px] z-2 flex min-h-16 items-center justify-between gap-3 rounded-[10px] border border-white/18 bg-linear-120 from-brand-night via-brand-deep via-48% to-brand-teal px-4 py-2.5 text-white shadow-control">
          <div>
            <h1 className="text-[17px] font-bold">Dauphine-Ey</h1>
            <p className="mt-0.5 text-[13px] opacity-85 max-[760px]:hidden">Carte interactive de la Tunisie</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/places" className="flex min-h-11 items-center rounded-lg px-3 font-semibold underline underline-offset-4 hover:bg-white/14">
              Lieux
            </Link>
            <ViewSwitch />
          </div>
        </header>
        <MapControls fullscreenTarget={root} />
        <Legend />
        <ChatBubble />
      </MapView>
    </main>
  );
}
