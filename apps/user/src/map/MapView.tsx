import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Map } from 'maplibre-gl';
import { LoadingScreen } from '../components/LoadingScreen';
import { TEXTS } from '../texts';
import { MapContext } from './MapContext';
import { createTunisiaMap } from './tunisia';
import { useMapMode } from './useMapMode';

/** Creates the map once and shares it, with its view mode, with the controls passed as children. */
export function MapView({ inert = false, hideLoading = false, children }: { inert?: boolean; hideLoading?: boolean; children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const instance = createTunisiaMap(container.current!);
    instance.once('load', () => setMap(instance));
    // Hide the loading screen once the first tiles are drawn, or after 10 s on a slow connection.
    const reveal = () => setReady(true);
    instance.once('idle', reveal);
    const timer = window.setTimeout(reveal, 10000);
    return () => {
      window.clearTimeout(timer);
      instance.remove();
      setMap(null);
    };
  }, []);

  const { mode, setMode } = useMapMode(map);
  const state = useMemo(() => ({ map, mode, setMode }), [map, mode, setMode]);

  return (
    <MapContext.Provider value={state}>
      {/* The controls come first so the keyboard reaches them before the places on the map;
          they still sit above it through their z-index. */}
      {children}
      {/* MapLibre's own CSS sets the map element to position: relative and wins over Tailwind's layered
          utilities, so the positioning goes on a wrapper and the map just fills it.
          `inert` takes the map and its markers out of reach while the list view covers them. */}
      <div className="absolute inset-0 isolate" inert={inert}>
        <div ref={container} className="h-full" role="application" aria-label={TEXTS.map.label} />
      </div>
      {/* Not over a page that does not need the map, such as an establishment page opened from a link. */}
      {!ready && !hideLoading && <LoadingScreen />}
    </MapContext.Provider>
  );
}
