import { useEffect, useState } from 'react';
import type { Area } from '../api/contract';
import { sameArea, snapArea } from '../data/area';

/** Time without a move before the places of the new area are searched: one search per stop, not one per frame. */
export const AREA_DELAY_MS = 400;

/** The visible area of the map, read once it stops moving. Null until there is a map. */
export function useVisibleArea(map: maplibregl.Map | null): Area | null {
  const [area, setArea] = useState<Area | null>(null);
  useEffect(() => {
    if (!map) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      const bounds = map.getBounds();
      const next = snapArea({ west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() });
      setArea((current) => (sameArea(current, next) ? current : next));
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(read, AREA_DELAY_MS);
    };
    read();
    map.on('moveend', later);
    return () => {
      clearTimeout(timer);
      map.off('moveend', later);
    };
  }, [map]);
  return area;
}
