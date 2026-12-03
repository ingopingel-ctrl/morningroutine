const CACHE_NAME = 'morning-routine-v4';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './exercises.js',
  './audio.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/01-lymphatic-hops.jpg',
  './images/02-body-waves.jpg',
  './images/03-trunk-twists.jpg',
  './images/04-arm-waves.jpg',
  './images/05-dead-arms.jpg',
  './images/06-golf-swings.jpg',
  './images/07-marches.jpg',
  './images/08-ballet-squats.jpg',
  './images/09-horseback-stance.jpg',
  // Optional: Kommentare entfernen, sobald eigene MP3-Clips in ./audio/ liegen:
  // './audio/01-lymphatic-hops.mp3',
  // './audio/02-body-waves.mp3',
  // './audio/03-trunk-twists.mp3',
  // './audio/04-arm-waves.mp3',
  // './audio/05-dead-arms.mp3',
  // './audio/06-golf-swings.mp3',
  // './audio/07-marches.mp3',
  // './audio/08-ballet-squats.mp3',
  // './audio/09-horseback-stance.mp3',
  // './audio/10-complete.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, responseToCache));
        }
        return networkResponse;
      });
    })
  );
});
