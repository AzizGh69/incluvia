import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl';

/**
 * The map's looks. All of them draw the same free OpenStreetMap data (OpenFreeMap, no key), with our own colours:
 * - standard: light and quiet, so the places stand out;
 * - satellite: Esri's imagery, with the same place names over it;
 * - contrast: dark, with strong lines and names, for people with low vision or who are bothered by glare.
 */
export const BASEMAPS = ['standard', 'satellite', 'contrast'] as const;
export type Basemap = (typeof BASEMAPS)[number];
/** What is drawn: the standard map follows the dark theme and the calm mode by itself. */
export type MapLook = Basemap | 'dark' | 'calm';
export function mapLook(basemap: Basemap, dark: boolean, calm: boolean): MapLook {
  return basemap !== 'standard' ? basemap : dark ? 'dark' : calm ? 'calm' : 'standard';
}

interface Palette {
  land: string; residential: string; green: string; sand: string; water: string; building: string;
  road: string; roadEdge: string; main: string; mainEdge: string; rail: string; boundary: string;
  text: string; minorText: string; waterText: string; halo: string;
  /** Outside Tunisia, and the country's border. */
  outside: string; outsideOpacity: number; border: string;
}

const PALETTES: Record<MapLook, Palette> = {
  standard: {
    land: '#f7f4ee', residential: '#f0ece4', green: '#d9ebd0', sand: '#f4ead3', water: '#a8d7e2', building: '#e7e0d5',
    road: '#ffffff', roadEdge: '#ddd6ca', main: '#ffe7b8', mainEdge: '#e3c07c', rail: '#cfc8bd', boundary: '#a99f90',
    text: '#26343f', minorText: '#55636e', waterText: '#1f6472', halo: '#ffffff',
    outside: '#e3e8ea', outsideOpacity: 0.72, border: '#8f74c7',
  },
  satellite: {
    land: '#0d2f47', residential: '#0d2f47', green: '#0d2f47', sand: '#0d2f47', water: '#0d2f47', building: '#0d2f47',
    road: '#ffffff', roadEdge: '#000000', main: '#ffffff', mainEdge: '#000000', rail: '#ffffff', boundary: '#ffffff',
    text: '#ffffff', minorText: '#ffffff', waterText: '#d9f3fa', halo: '#0b1a24',
    outside: '#0d2f47', outsideOpacity: 0.6, border: '#ffffff',
  },
  dark: {
    land: '#1b1527', residential: '#211a2f', green: '#1b2b26', sand: '#2a2430', water: '#14304a', building: '#2d243d',
    road: '#55476c', roadEdge: '#1b1527', main: '#8668ad', mainEdge: '#1b1527', rail: '#40354f', boundary: '#8a7ba3',
    text: '#f6f1ff', minorText: '#d2c6e2', waterText: '#a9d3f0', halo: '#120b1c',
    outside: '#0d0814', outsideOpacity: 0.65, border: '#cbaef7',
  },
  // Fewer tints behind, darker names and edges.
  calm: {
    land: '#f8f3e8', residential: '#f5efe3', green: '#dfe9d3', sand: '#f5ecd8', water: '#9fcbd8', building: '#e3d9c9',
    road: '#ffffff', roadEdge: '#a89c8c', main: '#ffdf9c', mainEdge: '#8a6420', rail: '#a89c8c', boundary: '#5c5266',
    text: '#170b24', minorText: '#34283f', waterText: '#0b3f4d', halo: '#ffffff',
    outside: '#e6e0d4', outsideOpacity: 0.75, border: '#43188a',
  },
  contrast: {
    land: '#0c1319', residential: '#131c24', green: '#14271c', sand: '#1b1a14', water: '#0a3f66', building: '#26323d',
    road: '#75838f', roadEdge: '#0c1319', main: '#ffd75e', mainEdge: '#0c1319', rail: '#4a5661', boundary: '#b9c4cd',
    text: '#ffffff', minorText: '#e6ecf1', waterText: '#a9e2ff', halo: '#000000',
    outside: '#000000', outsideOpacity: 0.62, border: '#7fe3ee',
  },
};

const SOURCE = 'streets';
const REGULAR = ['Noto Sans Regular'];
const BOLD = ['Noto Sans Bold'];
const ITALIC = ['Noto Sans Italic'];

/** Names on the map in the interface language when OpenStreetMap has them, else in Latin letters, else as written there. */
export function nameIn(language: string): unknown {
  return language === 'ar'
    ? ['coalesce', ['get', 'name:ar'], ['get', 'name']]
    : ['coalesce', ['get', `name:${language}`], ['get', 'name:latin'], ['get', 'name']];
}

const width = (...stops: number[]) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
const only = (...classes: string[]) => ['match', ['get', 'class'], classes, true, false];

/** The layers drawn from the vector source, bottom to top. Roads, areas and buildings are hidden over the imagery. */
function streetLayers(p: Palette): LayerSpecification[] {
  const fill = (id: string, layer: string, color: string, filter?: unknown, more: object = {}) => ({
    id, type: 'fill', source: SOURCE, 'source-layer': layer, ...(filter ? { filter } : {}), paint: { 'fill-color': color }, ...more,
  });
  const line = (id: string, color: string, size: unknown, filter: unknown, more: object = {}) => ({
    id, type: 'line', source: SOURCE, 'source-layer': 'transportation', filter,
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': size }, ...more,
  });
  const name = (id: string, layer: string, color: string, size: unknown, filter: unknown, layout: object = {}, more: object = {}) => ({
    id, type: 'symbol', source: SOURCE, 'source-layer': layer, filter,
    layout: { 'text-field': nameIn('fr'), 'text-font': REGULAR, 'text-size': size, 'text-max-width': 8, ...layout },
    paint: { 'text-color': color, 'text-halo-color': p.halo, 'text-halo-width': 1.6 }, ...more,
  });
  return [
    fill('green', 'landcover', p.green, only('wood', 'grass', 'farmland', 'wetland')),
    fill('sand', 'landcover', p.sand, only('sand')),
    fill('residential', 'landuse', p.residential, only('residential', 'commercial', 'retail', 'industrial')),
    fill('park', 'park', p.green),
    fill('water', 'water', p.water),
    { id: 'river', type: 'line', source: SOURCE, 'source-layer': 'waterway', paint: { 'line-color': p.water, 'line-width': width(8, 0.5, 14, 2, 18, 6) } },
    fill('building', 'building', p.building, undefined, { minzoom: 14 }),
    line('rail', p.rail, width(8, 0.6, 14, 1.4, 18, 3), only('rail', 'transit')),
    line('path', p.roadEdge, width(14, 0.8, 18, 2), only('path', 'track'), { minzoom: 14 }),
    line('minor-edge', p.roadEdge, width(12, 0.8, 14, 4, 18, 18), only('minor', 'service', 'tertiary'), { minzoom: 12 }),
    line('middle-edge', p.roadEdge, width(8, 1, 14, 7, 18, 24), only('secondary', 'primary'), { minzoom: 8 }),
    line('main-edge', p.mainEdge, width(5, 1, 10, 3.4, 14, 9, 18, 28), only('trunk', 'motorway')),
    line('minor', p.road, width(12, 0.4, 14, 2.8, 18, 15), only('minor', 'service', 'tertiary'), { minzoom: 12 }),
    line('middle', p.road, width(8, 0.5, 14, 5.4, 18, 21), only('secondary', 'primary'), { minzoom: 8 }),
    line('main', p.main, width(5, 0.5, 10, 2.2, 14, 7, 18, 25), only('trunk', 'motorway')),
    {
      id: 'region', type: 'line', source: SOURCE, 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 4],
      paint: { 'line-color': p.boundary, 'line-width': 1, 'line-dasharray': [3, 3], 'line-opacity': 0.5 },
    },
    name('road-name', 'transportation_name', p.minorText, width(13, 11, 18, 15), only('minor', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'),
      { 'symbol-placement': 'line', 'text-max-width': 20 }, { minzoom: 13 }),
    name('water-name', 'water_name', p.waterText, width(4, 12, 10, 16), ['has', 'name'], { 'text-font': ITALIC }),
    name('area-name', 'place', p.minorText, width(11, 12, 16, 16), only('suburb', 'quarter', 'neighbourhood', 'hamlet', 'village'), {}, { minzoom: 10.5 }),
    name('town-name', 'place', p.text, width(7, 12, 13, 18), only('town'), {}, { minzoom: 7.5 }),
    name('city-name', 'place', p.text, width(5, 13, 12, 22), only('city'), { 'text-font': BOLD, 'symbol-sort-key': ['get', 'rank'] }),
  ] as LayerSpecification[];
}

export const STREET_SOURCE = {
  type: 'vector', url: 'https://tiles.openfreemap.org/planet',
} as const;
export const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

const isName = (layer: LayerSpecification) => layer.type === 'symbol';
/** Whether a street layer is drawn with this look: over the imagery, only the names and the limits of the regions. */
const isDrawn = (layer: LayerSpecification, basemap: MapLook, names: boolean) =>
  isName(layer) ? names : basemap !== 'satellite' || layer.id === 'region';

/** Every layer of the map for a look, in order. The places are separate: HTML markers (PlaceMarkers). */
export function basemapLayers(basemap: MapLook, names = true): LayerSpecification[] {
  const p = PALETTES[basemap];
  const streets = streetLayers(p).map((layer) => ({
    ...layer, layout: { ...layer.layout, visibility: isDrawn(layer, basemap, names) ? 'visible' : 'none' },
  })) as LayerSpecification[];
  return [
    { id: 'land', type: 'background', paint: { 'background-color': p.land } },
    {
      id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-fade-duration': 0 },
      layout: { visibility: basemap === 'satellite' ? 'visible' : 'none' },
    },
    ...streets.filter((layer) => !isName(layer)),
    {
      id: 'outside', type: 'fill', source: 'tunisia', filter: ['==', ['get', 'kind'], 'mask'],
      // The shape of the country is simplified: right at the scale of the country, but not along a street of the coast.
      paint: { 'fill-color': p.outside, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, p.outsideOpacity, 11, 0] },
    },
    {
      id: 'border', type: 'line', source: 'tunisia', filter: ['==', ['get', 'kind'], 'border'],
      paint: { 'line-color': p.border, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 10, 0], 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.4, 10, 2] },
    },
    ...streets.filter(isName),
  ];
}

/** Changes the look in place: the sources, the camera and the places stay as they are. */
export function applyBasemap(map: MapLibreMap, basemap: MapLook, names: boolean): void {
  for (const layer of basemapLayers(basemap, names)) {
    if (!map.getLayer(layer.id)) continue;
    for (const [property, value] of Object.entries(layer.paint ?? {})) {
      map.setPaintProperty(layer.id, property as 'line-color', value as string);
    }
    const visibility = layer.layout?.visibility;
    if (visibility) map.setLayoutProperty(layer.id, 'visibility', visibility);
  }
}

/** Writes the names on the map in the interface language. */
export function applyMapLanguage(map: MapLibreMap, language: string): void {
  for (const layer of basemapLayers('standard').filter(isName)) {
    if (map.getLayer(layer.id)) map.setLayoutProperty(layer.id, 'text-field', nameIn(language));
  }
}

const STORAGE_KEY = 'dauphine-ey.map-look';

export function loadBasemap(): Basemap {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return BASEMAPS.find((item) => item === saved) ?? 'standard';
  } catch {
    return 'standard';
  }
}

export function saveBasemap(basemap: Basemap): void {
  try {
    localStorage.setItem(STORAGE_KEY, basemap);
  } catch {
    // Storage turned off: the choice lasts until the page is closed.
  }
}
