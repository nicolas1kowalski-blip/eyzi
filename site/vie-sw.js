// Le cahier de vie : reçoit les photos PARTAGÉES depuis la galerie d'un téléphone
// Android (« Partager → Cahier de vie »), les range le temps d'ouvrir la page,
// puis ouvre vie.html. Rien d'autre : les autres pages du site passent sans arrêt.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'POST' || url.pathname !== '/vie-partage') return;
  e.respondWith((async () => {
    let n = 0;
    try {
      const form = await e.request.formData();
      const files = form.getAll('photos').filter((f) => f && typeof f === 'object' && String(f.type || '').startsWith('image/'));
      const cache = await caches.open('vie-partage');
      for (const k of await cache.keys()) await cache.delete(k);
      for (const f of files.slice(0, 10)) {
        await cache.put('/vie-partage/' + n, new Response(f, { headers: { 'content-type': f.type, 'x-modifie': String(f.lastModified || 0) } }));
        n++;
      }
      const texte = String(form.get('text') || form.get('title') || '').slice(0, 600);
      if (texte) await cache.put('/vie-partage/texte', new Response(texte));
    } catch (err) { /* la page dira qu'aucune photo n'est arrivée */ }
    return Response.redirect('/vie.html?partage=' + n, 303);
  })());
});
