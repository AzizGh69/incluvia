import * as maplibregl from 'maplibre-gl';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const OVERVIEW: maplibregl.LngLatBoundsLike = [[7.5, 30.2], [11.8, 37.5]];
/** The map centre cannot leave this box, so Tunisia always stays in view. */
const CENTER_LIMITS = { west: 7.35, south: 30.15, east: 11.65, north: 37.6 };

/** Satellite map of Tunisia: no business data, everything outside the country is dimmed. */
export function createTunisiaMap(container: HTMLElement): maplibregl.Map {
  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      sources: {
        satellite: {
          type: 'raster', tiles: [`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`], tileSize: 256, maxzoom: 18,
          // Credits without a word to translate, since the map is created once whatever the language.
          attribution: '© Esri, Maxar, Earthstar Geographics',
        },
        labels: {
          type: 'raster', tiles: [`${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`],
          tileSize: 256, maxzoom: 16,
        },
        relief: {
          type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          encoding: 'terrarium', tileSize: 256, maxzoom: 15, attribution: '© Mapzen, AWS Terrain Tiles',
        },
        tunisia: { type: 'geojson', data: `${import.meta.env.BASE_URL}tunisia-mask.geojson` },
      },
      layers: [
        { id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-fade-duration': 0 } },
        { id: 'labels', type: 'raster', source: 'labels', minzoom: 6, paint: { 'raster-fade-duration': 0 } },
        {
          id: 'outside', type: 'fill', source: 'tunisia', filter: ['==', ['get', 'kind'], 'mask'],
          paint: { 'fill-color': '#0d2f47', 'fill-opacity': 0.62 },
        },
        {
          id: 'border', type: 'line', source: 'tunisia', filter: ['==', ['get', 'kind'], 'border'],
          paint: {
            'line-color': '#ffffff', 'line-opacity': 0.8,
            'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.2, 10, 2],
          },
        },
      ],
    },
    bounds: OVERVIEW,
    fitBoundsOptions: { padding: overviewPadding(container) },
    minZoom: 4.5,
    maxZoom: 18,
    attributionControl: false,
  });

  // Never folded into an "i" button (compact mode folds it as soon as the map is dragged): Esri's
  // terms ask for its credits to stay visible (Q-02). Nothing over the map may cover them (index.css).
  map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-left');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');

  map.on('move', () => {
    const { lng, lat } = map.getCenter();
    const boundedLng = Math.max(CENTER_LIMITS.west, Math.min(CENTER_LIMITS.east, lng));
    const boundedLat = Math.max(CENTER_LIMITS.south, Math.min(CENTER_LIMITS.north, lat));
    if (boundedLng !== lng || boundedLat !== lat) map.setCenter([boundedLng, boundedLat]);
  });
  return map;
}

export function showAllTunisia(map: maplibregl.Map): void {
  map.fitBounds(OVERVIEW, { padding: overviewPadding(map.getContainer()), duration: 700, pitch: 0, bearing: 0 });
}

/** Leaves room for the banner and its "Mon besoin" row at the top, and the chat bubble at the bottom. */
function overviewPadding(el: HTMLElement): maplibregl.PaddingOptions {
  const side = el.clientWidth < 600 ? 16 : 48;
  // Its height depends on the screen and the language. Tunis is at the top: a fixed value hid every place on phones.
  const banner = document.querySelector('main header')?.getBoundingClientRect().bottom ?? 0;
  return { top: Math.min(Math.max(150, banner + 24), el.clientHeight / 2), bottom: 60, left: side, right: side };
}
