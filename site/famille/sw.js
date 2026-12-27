// L'accès famille s'ouvre même sans réseau : la page est gardée, et remplacée par la nouvelle dès que le réseau est là.
const NOM = 'eyzi-famille-3', PAGES = ['/famille/', '/web/img/eyzi-logo.png', '/web/js/famille.js', '/web/js/ia.js', '/web/js/visio.js', '/web/js/message.js', '/web/js/visage.js', '/web/fonts/fredoka-latin-500-normal.woff2', '/web/fonts/fredoka-latin-600-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NOM).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((n) => n.startsWith('eyzi-famille-') && n !== NOM).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !PAGES.includes(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM);
    try { const r = await fetch(e.request); if (r.ok) c.put(u.pathname, r.clone()); return r; } catch { return (await c.match(u.pathname)) || Response.error(); }
  })());
});
