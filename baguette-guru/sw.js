// Baguette Guru Industrial Service Worker v12.0
const CACHE_NAME = 'baguette-guru-v12.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json?v=12.0',
  './favicon.svg?v=12.0',
  './icon-192.png?v=12.0',
  './icon-512.png?v=12.0',
  './apple-touch-icon.png?v=12.0',
  './style.css?v=12.0',
  './app.js?v=12.0',
  './knowledge_data.js?v=12.0'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Pass Gemini API calls and non-GET requests directly to network
  if (event.request.method !== 'GET' || url.includes('generativelanguage.googleapis.com')) {
    return;
  }

  // Only handle same-origin requests with Network-First + Cache Fallback
  if (!url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache).catch(() => {});
          });
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./');
      }
    })
  );
});
