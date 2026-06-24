const CACHE_NAME = 'makeablog-editor-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/assets/css/editor.css',
  '/assets/js/editor.js',
  '/assets/js/markdown.js',
  '/assets/js/image.js',
  '/assets/js/publisher.js',
  '/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
