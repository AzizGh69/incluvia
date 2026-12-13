import * as maplibregl from 'maplibre-gl';
// MapLibre needs this small plugin to join Arabic letters and write them right to left. Served with the app, not from another site.
import rtlPlugin from '../../../../node_modules/@mapbox/mapbox-gl-rtl-text/dist/mapbox-gl-rtl-text.js?url';
import { GLYPHS, STREET_SOURCE, basemapLayers, type MapLook } from './basemap';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const OVERVIEW: maplibregl.LngLatBoundsLike = [[7.5, 30.2], [11.8, 37.5]];
/** The map centre cannot leave this box, so Tunisia always stays in view. */
const CENTER_LIMITS = { west: 7.35, south: 30.15, east: 11.65, north: 37.6 };

/** Map of Tunisia, with everything outside the country dimmed. No business of OpenStreetMap is shown: only our places. */
export function createTunisiaMap(container: HTMLElement, basemap: MapLook): maplibregl.Map {
  if (maplibregl.getRTLTextPluginStatus() === 'unavailable') {
    // Only loaded when an Arabic name is drawn. Without it, names still show in the other languages.
    void maplibregl.setRTLTextPlugin(new URL(rtlPlugin, window.location.href).href, true).catch(() => {});
  }
  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      glyphs: GLYPHS,
      sources: {
        streets: STREET_SOURCE,
        satellite: {
          type: 'raster', tiles: [`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`], tileSize: 256, maxzoom: 18,
          // Credits without a word to translate, since the map is created once whatever the language.
          attribution: '© Esri, Maxar, Earthstar Geographics',
        },
        relief: {
          type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          encoding: 'terrarium', tileSize: 256, maxzoom: 15, attribution: '© Mapzen, AWS Terrain Tiles',
        },
        tunisia: { type: 'geojson', data: `${import.meta.env.BASE_URL}tunisia-mask.geojson` },
      },
      layers: basemapLayers(basemap),
    },
    bounds: OVERVIEW,
    fitBoundsOptions: { padding: 24 },
    minZoom: 4.5,
    maxZoom: 18,
    attributionControl: false,
  });

  withoutMotionInCalmMode(map);

  // The credits are a condition of the free map data (Q-02): written out at first, then folded into an "i" button after
  // five seconds, as OpenStreetMap allows, or when the map is dragged. Nothing over the map may cover them (index.css).
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
  map.once('idle', () => window.setTimeout(() => {
    map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
  }, CREDITS_SHOWN_MS));

  map.on('move', () => {
    const { lng, lat } = map.getCenter();
    const boundedLng = Math.max(CENTER_LIMITS.west, Math.min(CENTER_LIMITS.east, lng));
    const boundedLat = Math.max(CENTER_LIMITS.south, Math.min(CENTER_LIMITS.north, lat));
    if (boundedLng !== lng || boundedLat !== lat) map.setCenter([boundedLng, boundedLat]);
  });
  return map;
}

/** How long the credits stay written out: the least that OpenStreetMap asks for. */
const CREDITS_SHOWN_MS = 5000;

/** Calm mode (packages/ui) promises no movement: the map then jumps instead of gliding. Read at each move, as the person can change it. */
function withoutMotionInCalmMode(map: maplibregl.Map): void {
  const calm = () => document.documentElement.dataset.calm === 'true';
  const easeTo = map.easeTo.bind(map);
  const flyTo = map.flyTo.bind(map);
  map.easeTo = (options, data) => easeTo(calm() ? { ...options, animate: false } : options, data);
  map.flyTo = (options, data) => flyTo(calm() ? { ...options, animate: false } : options, data);
}
