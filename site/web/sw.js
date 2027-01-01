// Eyzi hors ligne : l'application et l'index des pictos sont gardés sur
// l'appareil ; chaque picto ARASAAC déjà vu est gardé aussi.
const VERSION = 'eyzi-web-28';
const PICTOS = 'eyzi-pictos';
const COQUILLE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/app.js', 'js/pictos.js', 'js/devine.js', 'js/francais.js', 'js/regard.js', 'js/voix.js', 'js/effets.js', 'js/ton.js', 'js/visage.js', 'js/donnees.js', 'js/ia.js', 'js/famille.js', 'js/passeport.js', 'js/gens.js', 'js/micro.js', 'js/visio.js',
  'data/pictos-fr.json', 'data/appel-mots.json', 'img/eyzi-logo.png', 'img/apple-touch-icon.png', 'img/favicon-32.png', 'img/icone-192.png', 'img/echelle-1.png', 'img/echelle-2.png', 'img/echelle-3.png', 'img/echelle-4.png', 'img/icone-512.png',
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-600-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2',
  'fonts/baloo-2-latin-500-normal.woff2', 'fonts/baloo-2-latin-700-normal.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== VERSION && k !== PICTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'static.arasaac.org') {
    // les pictos : d'abord ceux déjà gardés
    e.respondWith(caches.open(PICTOS).then(async (c) => {
      const ok = await c.match(e.request);
      if (ok) return ok;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // l'application : le réseau d'abord (pour les mises à jour), la copie gardée sans réseau
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copie)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
