/* Comprendre l’ICD : service worker versionné. Changer VERSION à chaque publication. */
const VERSION = '1.1.0';
const CACHE = `icd-${VERSION}`;
const CORE = ['./', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/content.js', 'js/sources.js', 'js/lexique.js', 'js/quiz.js', 'js/art.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'img/hero.webp', 'img/definition.webp', 'img/causes.webp', 'img/symptomes.webp',
  'img/complications.webp', 'img/diagnostic.webp', 'img/prise-en-charge.webp', 'img/vivre-avec.webp',
  'img/faq.webp', 'img/ressources.webp', 'img/lexique.webp', 'img/quiz.webp', 'img/sources.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('icd-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Réseau d'abord pour la page (nouvelle version visible), cache si hors ligne.
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
