import type { VitePWAOptions } from 'vite-plugin-pwa';

/**
 * The installable app (CONTEXT.md 8.2): its manifest and what its service worker keeps.
 *
 * The service worker keeps only the app's own files, built by Vite: JS (with the translations and the
 * sample data, which are bundled into it), CSS, HTML, fonts, icons and the outline of Tunisia. It has
 * no runtime caching at all, so every other request goes to the network as if it were not there:
 * - the Esri imagery and the relief tiles, whose terms must be checked first (Q-02);
 * - the API (VITE_API_URL): login and its token, reviews, the assistant, voice and position.
 */
export const PRECACHED_FILES = ['**/*.{js,css,html,woff2,png,svg,geojson}'];

/** The colours of Hiba's theme (packages/ui/src/theme.css, --color-brand-900), not new ones. */
export const THEME_COLOR = '#0d2f47';

export const pwaOptions: Partial<VitePWAOptions> = {
  strategies: 'generateSW',
  // A new version waits until the person presses "Recharger": nothing reloads on its own (UpdatePrompt).
  registerType: 'prompt',
  // Registered by UpdatePrompt, through virtual:pwa-register/react.
  injectRegister: false,
  // The icons are already in PRECACHED_FILES (and the plugin adds the manifest itself).
  includeManifestIcons: false,
  manifest: {
    // Q-16 (the name) is open: the project's name only.
    name: 'Dauphine-Ey',
    short_name: 'Dauphine-Ey',
    description: 'Carte des lieux audités pour leur accessibilité en Tunisie.',
    lang: 'fr',
    // "auto": the direction of each text (the spec allows it; the plugin's types only know ltr and rtl).
    dir: 'auto' as unknown as 'ltr',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: THEME_COLOR,
    background_color: THEME_COLOR,
    // TEMPORARY icons (the initials on the theme colour) until Hiba's logo.
    icons: [
      { src: '/icons/temporary-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/temporary-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/temporary-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: PRECACHED_FILES,
    // The map library makes the main file larger than Workbox's default limit of 2 MB.
    maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
    // Offline, the app's addresses (/, /place/:id, /login...) open the app.
    navigateFallback: 'index.html',
    // Never for the API, if it is served from the same address one day.
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
  },
};
