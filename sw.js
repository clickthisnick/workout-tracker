/* Offline shell for the gym. Relative URLs keep GitHub Pages subpaths working. */
const CACHE = 'wt-shell-v1';
const SHELL = [
  './',
  './index.html',
  './src/app.js',
  './sounds/beep.mp3',
  './manifest.webmanifest',
  './icon.svg',
  './src/workouts/active.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(SHELL).then(() =>
          fetch('./src/workouts/active.json')
            .then((response) => response.text())
            .then((text) => JSON.parse(text.replace(/^[ \t]*\/\/.*$/gm, '')))
            .then((data) => {
              const files = data && Array.isArray(data.workouts) ? data.workouts : [];
              return Promise.all(files.map((file) => cache.add('./src/workouts/' + file).catch(() => {})));
            })
            .catch(() => {})
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./index.html');
          return caches.match(request, { ignoreSearch: true });
        })
      )
  );
});
