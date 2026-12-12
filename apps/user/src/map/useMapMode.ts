import { useCallback, useRef, useState } from 'react';
import type { Map } from 'maplibre-gl';
import type { Mode } from './MapContext';

/** Plan and 3D views, from the prototype's views.ts. */
export function useMapMode(map: Map | null): { mode: Mode; setMode: (mode: Mode, move?: boolean) => void } {
  const [mode, setModeState] = useState<Mode>('plan');
  const current = useRef<Mode>('plan');

  const setMode = useCallback((next: Mode, move = true) => {
    if (!map || next === current.current) return;
    current.current = next;
    setModeState(next);
    map.stop();

    if (next === 'plan') {
      map.setTerrain(null);
    } else {
      map.setTerrain({ source: 'relief', exaggeration: 1.2 });
      map.setSky({
        'sky-color': '#7fb4e0', 'horizon-color': '#dbe9f4', 'fog-color': '#eef3f7',
        'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.4,
      });
    }

    // MapLibre skips these animations when the system asks for reduced motion.
    if (move) {
      if (next === 'plan') map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
      else map.easeTo({ pitch: 60, bearing: -20, duration: 1200 });
    }
  }, [map]);

  return { mode, setMode };
}
