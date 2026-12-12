import { createContext, useContext } from 'react';
import type { Map } from 'maplibre-gl';

/**
 * Plan (flat) or 3D (tilted, with relief).
 * The prototype's keyboard satellite flight mode is not ported: it needs Z/Q/S/D keys, so it does not
 * work on a phone, and it does not help anyone find an accessible place (proposed in issue #2).
 */
export type Mode = 'plan' | '3d';

export interface MapState {
  /** The MapLibre map, or null until its style has loaded. */
  map: Map | null;
  mode: Mode;
  /** Switches the mode. With `move: false` the camera stays where it is. */
  setMode: (mode: Mode, move?: boolean) => void;
}

export const MapContext = createContext<MapState | null>(null);

/** The map and its view mode, for any component inside <MapView>. */
export function useMap(): MapState {
  const state = useContext(MapContext);
  if (!state) throw new Error('useMap must be used inside <MapView>');
  return state;
}
