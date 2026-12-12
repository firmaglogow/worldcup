// Forma: praca bez internetu. Strona i silnik: najpierw sieć, w razie braku kopia. Pliki modelu: kopia, jeśli jest.
const C = 'forma-v1';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'core.js', 'wzorce.js', 'manifest.json', 'icon-180.png'])).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  const heavy = u.pathname.includes('/mp/');
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: true });
    if (heavy && hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.status === 200) c.put(e.request, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })());
});
