import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PRECACHED_FILES, pwaOptions } from './pwaOptions.ts';

// What must never be kept by the service worker (Q-02 for the imagery; the token, chat and position).
const NEVER_CACHED = [
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/8/101/134',
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/8/101/134',
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/134/101.png',
  'https://api.example.tn/api/auth/login',
  'https://api.example.tn/api/auth/me',
  'https://api.example.tn/api/establishments/20000000-0000-4000-8000-100000000001/reviews',
  'https://api.example.tn/api/review-images/abc.webp',
  'https://api.example.tn/api/assistant/messages',
  'https://api.example.tn/api/assistant/transcriptions',
  'https://api.example.tn/api/assistant/speech',
  'http://localhost:5180/api/auth/login',
];

type Rule = { urlPattern: unknown };
const matches = (rule: Rule, href: string) => {
  const url = new URL(href);
  const pattern = rule.urlPattern;
  if (pattern instanceof RegExp) return pattern.test(href);
  if (typeof pattern === 'string') return href.startsWith(pattern) || url.pathname.startsWith(pattern);
  if (typeof pattern === 'function') return Boolean(pattern({ url, request: {}, sameOrigin: false }));
  return true;
};

describe('what the service worker keeps', () => {
  const workbox = pwaOptions.workbox!;

  it('has no runtime rule that keeps the API, the Esri imagery or the map tiles', () => {
    const rules = (workbox.runtimeCaching ?? []) as Rule[];
    for (const href of NEVER_CACHED) {
      assert.deepEqual(rules.filter((rule) => matches(rule, href)), [], href);
    }
  });

  it('keeps only the files Vite builds for the app', () => {
    assert.deepEqual(workbox.globPatterns, PRECACHED_FILES);
    const extensions = PRECACHED_FILES.join(',');
    for (const kept of ['js', 'css', 'html', 'woff2', 'png', 'svg', 'geojson']) assert.match(extensions, new RegExp(`\\b${kept}\\b`));
    // No audio, no data files that could come from the API.
    for (const never of ['mp3', 'webm', 'ogg', 'wav', 'json', 'jpg', 'webp']) assert.doesNotMatch(extensions, new RegExp(`[{,]${never}[,}]`));
    assert.ok(!workbox.globDirectory, 'the build folder, not another one');
  });

  it('opens the app offline for its own addresses, never for the API', () => {
    assert.equal(workbox.navigateFallback, 'index.html');
    const deny = workbox.navigateFallbackDenylist ?? [];
    for (const path of ['/api/auth/login', '/api/assistant/messages']) assert.ok(deny.some((re) => re.test(path)), path);
    for (const path of ['/', '/place/20000000-0000-4000-8000-100000000001', '/login', '/signup']) {
      assert.ok(!deny.some((re) => re.test(path)), path);
    }
  });

  it('asks before updating, and has the manifest the store needs', () => {
    assert.equal(pwaOptions.registerType, 'prompt');
    assert.equal(pwaOptions.strategies, 'generateSW');
    const manifest = pwaOptions.manifest || {};
    assert.equal(manifest.name, 'Dauphine-Ey');
    assert.equal(manifest.short_name, 'Dauphine-Ey');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.lang, 'fr');
    const icons = manifest.icons ?? [];
    for (const size of ['192x192', '512x512']) assert.ok(icons.some((icon) => icon.sizes === size && icon.purpose === 'any'), size);
    assert.ok(icons.some((icon) => icon.purpose === 'maskable'));
  });
});
