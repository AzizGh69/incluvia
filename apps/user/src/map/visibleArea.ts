import type { LngLat, LngLatBounds, Map as MapLibreMap, PaddingOptions } from 'maplibre-gl';

/**
 * The part of the map that nothing covers. The header, the list, the place's panel and the assistant write how much
 * they cover on <html> (`--map-top`, `--panel-inline`, `--panel-cover`, `--chat-inline`, `--chat-cover`, `--dock-cover`), in pixels.
 */
export function coveredEdges(map: MapLibreMap): { top: number; right: number; bottom: number; left: number } {
  const style = getComputedStyle(document.documentElement);
  const px = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
  const { width, height } = map.getContainer().getBoundingClientRect();
  const wide = width >= 640; // Panels are beside the map from Tailwind's `sm`, and sheets at the bottom under it.
  const start = wide ? px('--panel-inline') : 0;
  const end = wide ? px('--chat-inline') : 0;
  const rtl = document.documentElement.dir === 'rtl';
  const top = Math.min(px('--map-top'), height * 0.4);
  const bottom = wide ? Math.min(px('--dock-cover'), Math.max(0, height - top - 160)) : Math.min(Math.max(px('--panel-cover'), px('--chat-cover')), Math.max(0, height - top - 100));
  // Two open panels can leave nothing between them on a tablet: something is then kept all the same.
  const share = Math.min(1, Math.max(0, width - 120) / Math.max(1, start + end));
  return { top, bottom, left: (rtl ? end : start) * share, right: (rtl ? start : end) * share };
}

/** Room around the places when the map is fitted to them: what is covered, and a margin for the markers. */
export function fitPadding(map: MapLibreMap): PaddingOptions {
  const { width, height } = map.getContainer().getBoundingClientRect();
  const edges = coveredEdges(map);
  const x = Math.max(0, Math.min(56, (width - edges.left - edges.right) / 4));
  const y = Math.max(0, Math.min(64, (height - edges.top - edges.bottom) / 4));
  return { top: edges.top + y, bottom: edges.bottom + y * 1.3, left: edges.left + x, right: edges.right + x };
}

/** From the middle of the map to the middle of its visible part, for `easeTo({ center, offset })`. */
export function visibleOffset(map: MapLibreMap): [number, number] {
  const edges = coveredEdges(map);
  return [(edges.left - edges.right) / 2, (edges.top - edges.bottom) / 2];
}

/** Whether a position is on screen and not under a panel or the edge. */
export function isInView(map: MapLibreMap, position: [number, number]): boolean {
  const { width, height } = map.getContainer().getBoundingClientRect();
  const edges = coveredEdges(map);
  const { x, y } = map.project(position);
  return x > edges.left + 40 && x < width - edges.right - 40 && y > edges.top + 56 && y < height - edges.bottom - 12;
}

/** A test for "in the area the person sees", for the list. Falls back on the whole map when it is tilted or not measured. */
export function seenArea(map: MapLibreMap): { contains: (position: [number, number]) => boolean } {
  const bounds: LngLatBounds = map.getBounds();
  const { width, height } = map.getContainer?.().getBoundingClientRect() ?? { width: 0, height: 0 };
  if (!width || map.getPitch() > 0) return { contains: (position) => bounds.contains(position) };
  const edges = coveredEdges(map);
  const northWest: LngLat = map.unproject([edges.left, edges.top]);
  const southEast: LngLat = map.unproject([width - edges.right, height - edges.bottom]);
  return {
    contains: ([lng, lat]) => lng >= northWest.lng && lng <= southEast.lng && lat <= northWest.lat && lat >= southEast.lat,
  };
}
