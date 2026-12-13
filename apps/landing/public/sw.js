// The map used to be at this address and kept its files on the device. It moved, so this removes them.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('dauphine-ey-')).map((key) => caches.delete(key))))
      .then(() => self.registration.unregister()),
  );
});
