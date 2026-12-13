import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';

type App = { name: string; shortName: string; description: string; color: string; icon: 'user' | 'admin' | 'business' };

/**
 * Makes a built app installable and able to open without a network (D-47). Used by the three apps; nothing happens
 * in development.
 *
 * Only the files of the app itself are kept on the device. Answers of the API, map images and photos never are: they
 * can be private, or old. Without a network the app opens and says that it cannot reach the server.
 */
export function installable(app: App): Plugin {
  let config: ResolvedConfig;
  const icon = (size: string) => `icon-${size}.png`;
  const manifest = {
    name: app.name,
    short_name: app.shortName,
    description: app.description,
    lang: 'fr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: app.color,
    icons: [
      { src: icon('192'), sizes: '192x192', type: 'image/png' },
      { src: icon('512'), sizes: '512x512', type: 'image/png' },
      { src: icon('maskable'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return {
    name: 'dauphine-ey-installable',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    transformIndexHtml: () => [
      { tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `/${icon('apple')}` }, injectTo: 'head' },
      { tag: 'script', attrs: { type: 'module' }, children: "navigator.serviceWorker?.register('/sw.js');", injectTo: 'body' },
    ],
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifest) });
      for (const size of ['192', '512', 'maskable', 'apple']) {
        const source = readFileSync(join(config.root, '../../tools/pwa/icons', `${app.icon}-${size}.png`));
        this.emitFile({ type: 'asset', fileName: icon(size), source });
      }
    },
    closeBundle() {
      const out = join(config.root, config.build.outDir);
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((file) => file.isFile() && file.name !== 'sw.js')
        .map((file) => '/' + relative(out, join(file.parentPath, file.name)).replaceAll('\\', '/'))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)));
      writeFileSync(join(out, 'sw.js'), serviceWorker(hash.digest('hex').slice(0, 12), files));
    },
  };
}

/** A new version waits until every tab is closed, so that an open page never loses the files it still needs. */
const serviceWorker = (version: string, files: string[]) => `
const CACHE = 'dauphine-ey-${version}';
// The page is kept as "/": Cloudflare Pages redirects /index.html to it, and a browser refuses to open a redirected copy.
const FILES = ${JSON.stringify(files.map((file) => (file === '/index.html' ? '/' : file)))};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
});

// Everything that is not a file of the app goes to the network as usual, and is never kept.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/')));
  } else if (FILES.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((kept) => kept ?? fetch(event.request)));
  }
});
`;
